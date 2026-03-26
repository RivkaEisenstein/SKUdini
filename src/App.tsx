import { useState, useRef } from 'react';
import { Sparkles, Repeat, Package, ArrowRight, X, Upload, Download, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [isNrcModalOpen, setIsNrcModalOpen] = useState(false);
  const [comingSoonData, setComingSoonData] = useState({ isOpen: false, title: '' });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [sendSuccess, setSendSuccess] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [responseHtml, setResponseHtml] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const escapeHtml = (value: string) =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const normalizeErrors = (message: unknown): string[] => {
    if (Array.isArray(message)) {
      return message.flatMap((item) => normalizeErrors(item));
    }

    if (message && typeof message === 'object') {
      return Object.entries(message).flatMap(([key, value]) => {
        if (typeof value === 'string') {
          return [`${key}: ${value}`];
        }

        if (Array.isArray(value)) {
          return value.map((item) => `${key}: ${typeof item === 'string' ? item : JSON.stringify(item)}`);
        }

        return [`${key}: ${JSON.stringify(value)}`];
      });
    }

    if (typeof message === 'string') {
      const trimmed = message.trim();

      try {
        const parsed = JSON.parse(trimmed);
        return normalizeErrors(parsed);
      } catch {
        // keep raw string handling below
      }

      return trimmed
        .split(/\r?\n/)
        .map((line) => line.trim())
        .map((line) => line.replace(/^"|"$/g, '').replace(/,$/, '').trim())
        .filter(Boolean);
    }

    if (message == null) {
      return ['Unknown error'];
    }

    return [String(message)];
  };

  const buildErrorHtml = (message: unknown) => {
    const errors = normalizeErrors(message);
    const content = errors.length === 1
      ? `<div style="color: #b91c1c; margin-top: 4px; white-space: pre-wrap; line-height: 1.6; word-break: break-word;">${escapeHtml(errors[0])}</div>`
      : `
        <div style="display: flex; flex-direction: column; gap: 8px; margin-top: 8px;">
          ${errors.map((error) => `
            <div style="padding: 10px 12px; background: #ffffff; border: 1px solid #fecaca; border-radius: 8px; color: #b91c1c; line-height: 1.5; word-break: break-word;">
              ${escapeHtml(error)}
            </div>
          `).join('')}
        </div>
      `;

    return `
      <div style="padding: 18px; background: linear-gradient(180deg, #fff5f5 0%, #ffffff 100%); border-radius: 14px; font-family: system-ui, sans-serif; border: 1px solid #fecaca; box-shadow: 0 8px 24px rgba(220, 38, 38, 0.08);">
        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 14px;">
          <div style="width: 28px; height: 28px; border-radius: 9999px; background: #fee2e2; color: #dc2626; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 16px; flex-shrink: 0;">✕</div>
          <div>
            <div style="font-size: 13px; color: #991b1b; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em;">Upload failed</div>
            <div style="font-size: 18px; color: #b91c1c; font-weight: 700;">Please review the following errors</div>
          </div>
        </div>
        <div style="padding: 14px; background: #fff7f7; border: 1px solid #fee2e2; border-radius: 10px;">
          <strong style="color: #c62828; display: block; margin-bottom: 4px;">Error details</strong>
          ${content}
        </div>
      </div>
    `;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
      setSendSuccess(false);
      setSendError(null);
      setResponseHtml(null);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setSelectedFile(e.dataTransfer.files[0]);
      setSendSuccess(false);
      setSendError(null);
      setResponseHtml(null);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleSendToWebhook = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!selectedFile) return;
    
    setIsSending(true);
    setSendSuccess(false);
    setSendError(null);
    setResponseHtml(null);

    try {
      // Create FormData and append file
      const formData = new FormData();
      formData.append('file', selectedFile);
      
      // Make POST call to webhook
      const response = await fetch(
        
        'https://n8n-dev.nice.com/webhook/67455fd4-f52d-42e1-a48b-9f52e6810b40',
        {
          method: 'POST',
          body: formData,
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Parse JSON response
      const jsonResponse = await response.json();
      console.log('jsonResponse', jsonResponse);
      
      let html = '';
      let hasResponseError = false;

      if (jsonResponse.errors) {
        hasResponseError = true;
        html = buildErrorHtml(jsonResponse.errors);
      } else if (jsonResponse.html) {
        try {
          // Extract text from HTML (remove <h2> and <pre> tags)
          const tempDiv = document.createElement('div');
          tempDiv.innerHTML = jsonResponse.html;
          const preElement = tempDiv.querySelector('pre');
          
          if (preElement) {
            const jsonText = preElement.textContent || '';
            
            // Parse the outer JSON
            const fullData = JSON.parse(jsonText);
            
            // The structure has ReturnDataSetClass as a property
            const outerData = fullData.ReturnDataSetClass;
            
            if (!outerData) {
              throw new Error('ReturnDataSetClass not found in response');
            }
            
            // Get response from ReturnDataSet -> diffgr:diffgram -> namsp -> Table -> response
            const responseStr = outerData.ReturnDataSet?.['diffgr:diffgram']?.namsp?.Table?.response;
            
            if (responseStr) {
              const innerJson = JSON.parse(responseStr);

              if (innerJson.errors || innerJson.error) {
                hasResponseError = true;
                html = buildErrorHtml(innerJson.errors || innerJson.error);
              } else {
              
                html = `
                  <div style="padding: 16px; background: #f5f5f5; border-radius: 8px; font-family: system-ui, sans-serif;">
                    <div style="margin-bottom: 16px;">
                      <strong style="font-size: 14px;">Status:</strong>
                      <span style="color: ${innerJson.success ? '#4caf50' : '#d32f2f'}; font-weight: bold; font-size: 16px; margin-left: 8px;">
                        ${innerJson.success ? '✓ Success' : '✗ Failed'}
                      </span>
                    </div>
                    ${innerJson.api_request_log_id ? `
                      <div style="margin-bottom: 12px; padding: 8px; background: #e3f2fd; border-radius: 4px;">
                        <strong style="color: #1565c0;">Request Log ID:</strong>
                        <span style="margin-left: 8px; color: #0d47a1;">${escapeHtml(String(innerJson.api_request_log_id))}</span>
                      </div>
                    ` : ''}
                    ${innerJson.data && Object.keys(innerJson.data).length > 0 ? `
                      <div style="padding: 8px; background: #f5f5f5; border-radius: 4px;">
                        <strong>Data:</strong>
                        <pre style="background: #fff; padding: 8px; border-radius: 4px; margin-top: 8px; overflow-x: auto;">${escapeHtml(JSON.stringify(innerJson.data, null, 2))}</pre>
                      </div>
                    ` : ''}
                  </div>
                `;
              }
            } else {
              throw new Error('Response data not found at expected path');
            }
          }
        } catch (parseError) {
          console.error('Parse error:', parseError);
          console.error('Full response:', jsonResponse);
          hasResponseError = true;
          html = buildErrorHtml(parseError instanceof Error ? parseError.message : 'Failed to parse response');
        }
      }
      
      setResponseHtml(html);
      setSendSuccess(!hasResponseError);
    } catch (err: any) {
      setSendError(err.message || "An error occurred while sending");
    } finally {
      setIsSending(false);
    }
  };

  const handleDownloadTemplate = () => {
    // Dummy download function
    const content = "Feature Name,Description,Price,Currency\nFeature A,This is feature A,100,USD";
    const blob = new Blob([content], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'NRC_Feature_Template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans selection:bg-indigo-100 selection:text-indigo-900 relative">
      
      {/* Background Robot Image */}
      {/* Note: Save the uploaded robot image as 'robot.png' in the 'public' folder */}
      <div className="fixed inset-0 z-0 pointer-events-none flex items-center justify-center opacity-15 md:opacity-25 overflow-hidden">
        <img 
          src="/robot.png" 
          alt="Robot Magician" 
          className="w-full h-full max-w-5xl object-contain mix-blend-multiply"
        />
      </div>

      {/* Navigation / Logo */}
      <nav className="w-full p-8 flex justify-start items-center absolute top-0 left-0 z-50">
        <div className="flex items-center">
          <img src="/nice-logo.svg" alt="NiCE" className="h-10" />
        </div>
      </nav>

      {/* Header */}
      <header className="pt-32 pb-16 px-6 text-center max-w-3xl mx-auto relative z-10">
        <motion.div 
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-600 text-sm font-medium mb-6 border border-indigo-100 shadow-sm">
            <Sparkles className="w-4 h-4" />
            <span>Smart SKU Creator</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold text-slate-900 tracking-tight mb-6">
            SKUdini
          </h1>
          <p className="text-lg md:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Master of billing magic. Select your starting point to conjure the perfect SKU with our intelligent creation engine.
          </p>
        </motion.div>
      </header>

      {/* Main Content - 3 Squares */}
      <main className="flex-1 flex items-start justify-center px-6 md:px-12 pb-24 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 w-full max-w-6xl">
          
          {/* Square 1: NRC Features */}
          <motion.button 
            onClick={() => setIsNrcModalOpen(true)}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.5 }}
            className="group relative aspect-square rounded-[2.5rem] border border-slate-200/60 bg-white/70 backdrop-blur-xl p-10 text-left transition-all hover:shadow-2xl hover:shadow-indigo-500/10 hover:border-indigo-300 flex flex-col hover:-translate-y-2"
          >
            <div className="w-24 h-24 rounded-3xl bg-indigo-50 border border-indigo-100 flex items-center justify-center group-hover:bg-indigo-100 group-hover:border-indigo-200 transition-all duration-300 mb-auto group-hover:scale-110 shadow-sm">
              <Sparkles className="w-12 h-12 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-3xl font-bold text-slate-900 mb-4 tracking-tight">NRC Features</h2>
              <p className="text-slate-600 leading-relaxed text-lg">One-time additions and non-recurring charges for your billing setup.</p>
            </div>
            <div className="absolute bottom-10 right-10 opacity-0 -translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
              <div className="w-12 h-12 rounded-full bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30">
                <ArrowRight className="w-6 h-6 text-white" />
              </div>
            </div>
          </motion.button>

          {/* Square 2: Usage/MRC Products */}
          <motion.button 
            onClick={() => setComingSoonData({ isOpen: true, title: 'Usage / MRC' })}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="group relative aspect-square rounded-[2.5rem] border border-slate-200/60 bg-white/70 backdrop-blur-xl p-10 text-left transition-all hover:shadow-2xl hover:shadow-indigo-500/10 hover:border-indigo-300 flex flex-col hover:-translate-y-2"
          >
            <div className="w-24 h-24 rounded-3xl bg-indigo-50 border border-indigo-100 flex items-center justify-center group-hover:bg-indigo-100 group-hover:border-indigo-200 transition-all duration-300 mb-auto group-hover:scale-110 shadow-sm">
              <Repeat className="w-12 h-12 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-3xl font-bold text-slate-900 mb-4 tracking-tight">Usage / MRC</h2>
              <p className="text-slate-600 leading-relaxed text-lg">Monthly recurring products and usage-based billing configurations.</p>
            </div>
            <div className="absolute bottom-10 right-10 opacity-0 -translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
              <div className="w-12 h-12 rounded-full bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30">
                <ArrowRight className="w-6 h-6 text-white" />
              </div>
            </div>
          </motion.button>

          {/* Square 3: Bundle */}
          <motion.button 
            onClick={() => setComingSoonData({ isOpen: true, title: 'Bundle' })}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="group relative aspect-square rounded-[2.5rem] border border-slate-200/60 bg-white/70 backdrop-blur-xl p-10 text-left transition-all hover:shadow-2xl hover:shadow-indigo-500/10 hover:border-indigo-300 flex flex-col hover:-translate-y-2"
          >
            <div className="w-24 h-24 rounded-3xl bg-indigo-50 border border-indigo-100 flex items-center justify-center group-hover:bg-indigo-100 group-hover:border-indigo-200 transition-all duration-300 mb-auto group-hover:scale-110 shadow-sm">
              <Package className="w-12 h-12 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-3xl font-bold text-slate-900 mb-4 tracking-tight">Bundle</h2>
              <p className="text-slate-600 leading-relaxed text-lg">Combine multiple products and features into a powerful package.</p>
            </div>
            <div className="absolute bottom-10 right-10 opacity-0 -translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
              <div className="w-12 h-12 rounded-full bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30">
                <ArrowRight className="w-6 h-6 text-white" />
              </div>
            </div>
          </motion.button>

        </div>
      </main>

      {/* NRC Modal */}
      <AnimatePresence>
        {isNrcModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsNrcModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl max-h-[90vh] bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-100 flex flex-col"
            >
              {/* Modal Header */}
              <div className="flex-shrink-0 flex items-center justify-between p-6 md:p-8 border-b border-slate-100">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900 tracking-tight">NRC Features</h2>
                  <p className="text-slate-500 mt-1">Upload your feature file or download the template</p>
                </div>
                <button 
                  onClick={() => setIsNrcModalOpen(false)}
                  className="flex-shrink-0 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Modal Body - Scrollable */}
              <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8">
                
                {/* Upload Area */}
                <div 
                  className="border-2 border-dashed border-slate-200 rounded-3xl p-10 flex flex-col items-center justify-center text-center hover:bg-slate-50 hover:border-indigo-300 transition-colors group relative"
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                >
                  <input 
                    type="file" 
                    className="hidden" 
                    ref={fileInputRef} 
                    onChange={handleFileChange}
                    accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                  />
                  
                  {selectedFile ? (
                    <div className="flex flex-col items-center">
                      <div className="w-16 h-16 rounded-2xl bg-emerald-50 flex items-center justify-center mb-4">
                        <FileText className="w-8 h-8 text-emerald-500" />
                      </div>
                      <h3 className="text-lg font-semibold text-slate-900 mb-1">File Selected</h3>
                      <p className="text-slate-500 mb-6">{selectedFile.name}</p>
                      
                      {sendSuccess && (
                        <div className="mb-6 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg text-sm font-medium border border-emerald-200">
                          Successfully sent to webhook!
                        </div>
                      )}
                      
                      {sendError && (
                        <div className="mb-6 px-4 py-2 bg-red-50 text-red-700 rounded-lg text-sm font-medium border border-red-200">
                          {sendError}
                        </div>
                      )}

                      {responseHtml && (
                        <div className="w-full mb-6 flex flex-col">
                          <div className="max-h-80 overflow-y-auto border border-slate-200 rounded-xl p-4 bg-slate-50">
                            <div 
                              className="text-left text-sm max-w-none"
                              dangerouslySetInnerHTML={{ __html: responseHtml }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="flex items-center gap-3 flex-wrap justify-center">
                        {sendSuccess ? (
                          <>
                            <button 
                              className="px-5 py-2.5 bg-[#5b45ff] text-white rounded-xl font-medium hover:bg-[#4a35e8] transition-colors shadow-sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedFile(null);
                                setSendSuccess(false);
                                setSendError(null);
                                setResponseHtml(null);
                                if (fileInputRef.current) fileInputRef.current.value = '';
                              }}
                            >
                              Upload Another File
                            </button>
                          </>
                        ) : (
                          <>
                            <button 
                              className="px-5 py-2.5 bg-slate-50 text-slate-600 rounded-xl font-medium hover:bg-slate-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedFile(null);
                                setSendSuccess(false);
                                setSendError(null);
                                setResponseHtml(null);
                                if (fileInputRef.current) fileInputRef.current.value = '';
                              }}
                              disabled={isSending}
                            >
                              Remove File
                            </button>
                            <button 
                              className="px-5 py-2.5 bg-[#5b45ff] text-white rounded-xl font-medium hover:bg-[#4a35e8] transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                              onClick={handleSendToWebhook}
                              disabled={isSending}
                            >
                              {isSending ? (
                                <>
                                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                  Sending...
                                </>
                              ) : (
                                'Send to Webhook'
                              )}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                        <Upload className="w-8 h-8 text-indigo-500" />
                      </div>
                      <h3 className="text-lg font-semibold text-slate-900 mb-2">Upload NRC Feature File</h3>
                      <p className="text-slate-500 max-w-sm mb-6">
                        Drag and drop your CSV or Excel file here, or click to browse your files.
                      </p>
                      <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-200"
                      >
                        Select File
                      </button>
                    </>
                  )}
                </div>

                {/* Divider */}
                <div className="flex items-center gap-4">
                  <div className="flex-1 h-px bg-slate-100"></div>
                  <span className="text-sm font-medium text-slate-400 uppercase tracking-wider">or</span>
                  <div className="flex-1 h-px bg-slate-100"></div>
                </div>

                {/* Download Template */}
                <div className="flex items-center justify-between p-6 rounded-2xl bg-slate-50 border border-slate-100">
                  <div>
                    <h4 className="font-semibold text-slate-900">Need a starting point?</h4>
                    <p className="text-sm text-slate-500 mt-1">Download our standard NRC Feature template</p>
                  </div>
                  <button 
                    onClick={handleDownloadTemplate}
                    className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl font-medium hover:bg-slate-50 hover:border-slate-300 transition-colors shadow-sm"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Template</span>
                  </button>
                </div>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Coming Soon Modal */}
      <AnimatePresence>
        {comingSoonData.isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setComingSoonData({ isOpen: false, title: '' })}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-100 p-8 text-center"
            >
              <button 
                onClick={() => setComingSoonData({ isOpen: false, title: '' })}
                className="absolute top-6 right-6 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
              
              <div className="w-20 h-20 mx-auto bg-indigo-50 rounded-full flex items-center justify-center mb-6">
                <Sparkles className="w-10 h-10 text-indigo-500" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">{comingSoonData.title}</h2>
              <p className="text-slate-500 mb-8">
                This feature is currently brewing in our magic cauldron. Check back soon!
              </p>
              <button 
                onClick={() => setComingSoonData({ isOpen: false, title: '' })}
                className="w-full py-3 px-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium transition-colors shadow-sm shadow-indigo-200"
              >
                Got it
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
