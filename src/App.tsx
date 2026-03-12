import { useState, useRef } from 'react';
import { Sparkles, Repeat, Package, ArrowRight, X, Upload, Download, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [isNrcModalOpen, setIsNrcModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [apiResponse, setApiResponse] = useState<string | { __html: string } | null>(null);
  const [responseMessage, setResponseMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const validTypes = ['text/csv', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'];
      const validExtensions = ['.csv', '.xlsx', '.xls'];
      
      const isValidType = validTypes.includes(file.type);
      const isValidExtension = validExtensions.some(ext => file.name.toLowerCase().endsWith(ext));
      
      if (isValidType || isValidExtension) {
        setSelectedFile(file);
      } else {
        alert('Please select only CSV or Excel files (.csv, .xlsx, .xls)');
      }
    }
  };

  const handleSendToWebhook = async () => {
    if (!selectedFile) return;
    setSending(true);
    setApiResponse(null);
    setResponseMessage(null);
    const formData = new FormData();
    formData.append('file', selectedFile);
    try {
      const response = await fetch('https://n8n-dev.nice.com/webhook/67455fd4-f52d-42e1-a48b-9f52e6810b40', {
        method: 'POST',
        body: formData,
      });
      const text = await response.text();
      console.log("textrivka" + text);
      let formatted: string | { __html: string } = text;
      let extractedResponse = null;

      if (response.status === 500) {
        setResponseMessage('Server error (500). Please try again later.');
        setApiResponse(null);
      } else if (response.status === 404) {
        setResponseMessage('Not found (404). The endpoint does not exist.');
        setApiResponse(null);
      } else if (!response.ok) {
        setResponseMessage(`Unexpected error (${response.status}).`);
        setApiResponse(null);
      } else {
        try {
          const json = JSON.parse(text);
          extractedResponse = json?.ReturnDataSetClass?.ReturnDataSet?.['diffgr:diffgram']?.namsp?.Table?.response;
          let errorMessage = null;
          if (extractedResponse) {
            try {
              const parsedResponse = JSON.parse(extractedResponse);
              errorMessage = parsedResponse?.error;
              if (errorMessage) {
                setResponseMessage(errorMessage);
              } else {
                setResponseMessage(extractedResponse);
              }
            } catch {
              setResponseMessage(extractedResponse);
            }
          } else {
            setResponseMessage('No response found in API result.');
          }

         if (json.html) {
  formatted = { __html: json.html };
} else {
  formatted = JSON.stringify(json, null, 2);
}
        } catch {
          setResponseMessage('Failed to parse API response.');
        }
        setApiResponse(formatted);
      }
    } catch (error) {
      setApiResponse('Failed to upload file to n8n.');
      setResponseMessage('Failed to upload file to n8n.');
      console.error('Failed to upload file to n8n:', error);
    } finally {
      setSending(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      const validTypes = ['text/csv', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'];
      const validExtensions = ['.csv', '.xlsx', '.xls'];
      
      const isValidType = validTypes.includes(file.type);
      const isValidExtension = validExtensions.some(ext => file.name.toLowerCase().endsWith(ext));
      
      if (isValidType || isValidExtension) {
        setSelectedFile(file);
      } else {
        alert('Please select only CSV or Excel files (.csv, .xlsx, .xls)');
      }
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDownloadTemplate = () => {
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
      <div className="fixed inset-0 z-0 pointer-events-none flex items-center justify-center opacity-15 md:opacity-25 overflow-hidden">
        <img src="/robot.png" alt="Robot Magician" className="w-full h-full max-w-5xl object-contain mix-blend-multiply" />
      </div>

      {/* Navigation / Logo */}
      <nav className="w-full p-2 flex justify-start items-center absolute top-0 left-0 z-50">
        <div className="flex items-center">
          <img src="/nice-new-logo.png.png" alt="NICE Logo" className="h-32 object-contain" />
        </div>
      </nav>

      {/* Header */}
      <header className="pt-32 pb-16 px-6 text-center max-w-3xl mx-auto relative z-10">
        <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5, ease: "easeOut" }}>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-600 text-sm font-medium mb-6 border border-indigo-100 shadow-sm">
            <Sparkles className="w-4 h-4" />
            <span>Smart SKU Creator</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold text-slate-900 tracking-tight mb-6">SKUdini</h1>
          <p className="text-lg md:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Master of billing magic. Select your starting point to conjure the perfect SKU with our intelligent creation engine.
          </p>
        </motion.div>
      </header>

      {/* Main Content - 3 Squares */}
      <main className="flex-1 flex items-start justify-center px-6 md:px-12 pb-24 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 w-full max-w-6xl">
          {/* Square 1: NRC Features */}
          <motion.button onClick={() => setIsNrcModalOpen(true)} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1, duration: 0.5 }} className="group relative aspect-square rounded-[2.5rem] border border-slate-200/60 bg-white/70 backdrop-blur-xl p-10 text-left transition-all hover:shadow-2xl hover:shadow-indigo-500/10 hover:border-indigo-300 flex flex-col hover:-translate-y-2">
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
          <motion.button initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2, duration: 0.5 }} className="group relative aspect-square rounded-[2.5rem] border border-slate-200/60 bg-white/70 backdrop-blur-xl p-10 text-left transition-all hover:shadow-2xl hover:shadow-indigo-500/10 hover:border-indigo-300 flex flex-col hover:-translate-y-2">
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
          <motion.button initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3, duration: 0.5 }} className="group relative aspect-square rounded-[2.5rem] border border-slate-200/60 bg-white/70 backdrop-blur-xl p-10 text-left transition-all hover:shadow-2xl hover:shadow-indigo-500/10 hover:border-indigo-300 flex flex-col hover:-translate-y-2">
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
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsNrcModalOpen(false)} className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-2xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-100">
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 md:p-8 border-b border-slate-100">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900 tracking-tight">NRC Features</h2>
                  <p className="text-slate-500 mt-1">Upload your feature file or download the template</p>
                </div>
                <button onClick={() => setIsNrcModalOpen(false)} className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 md:p-8 space-y-8">
                {/* Upload Area */}
                <div className="border-2 border-dashed border-slate-200 rounded-3xl p-10 flex flex-col items-center justify-center text-center hover:bg-slate-50 hover:border-indigo-300 transition-colors group relative" onDrop={handleDrop} onDragOver={handleDragOver}>
                  <input type="file" className="hidden" ref={fileInputRef} onChange={handleFileChange} accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel" />

                  {selectedFile ? (
                    <div className="flex flex-col items-center">
                      <div className="w-16 h-16 rounded-2xl bg-emerald-50 flex items-center justify-center mb-4">
                        <FileText className="w-8 h-8 text-emerald-500" />
                      </div>
                      <h3 className="text-lg font-semibold text-slate-900 mb-1">File Selected</h3>
                      <p className="text-slate-500 mb-4">{selectedFile.name}</p>
                      <div className="flex gap-2">
                        <button className="px-6 py-2 bg-slate-100 text-slate-700 rounded-xl font-medium hover:bg-slate-200 transition-colors" onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}>Remove File</button>
                        <button className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors" onClick={(e) => {
                          e.stopPropagation();
                          handleSendToWebhook();
                        }} disabled={sending}>{sending ? 'Sending...' : 'Send to Webhook'}</button>
                      </div>
                      {sending && (<div className="mt-4 text-indigo-600 font-medium">Sending...</div>)}
                      {responseMessage && (
                        <div className="mt-6 w-full max-w-xl rounded-xl border border-emerald-200 bg-emerald-50 p-4 overflow-auto text-slate-900" style={{ maxHeight: 400 }}>
                          <div className="font-bold mb-2">API Response</div>
                          <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{responseMessage}</pre>
                          <button className="mt-4 px-5 py-2 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors" onClick={() => {
                            setSelectedFile(null);
                            setApiResponse(null);
                            setResponseMessage(null);
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}>Upload Another File</button>
                        </div>
                      )}
                      {!responseMessage && apiResponse && (
                        <div className="mt-6 w-full max-w-xl rounded-xl border border-slate-200 bg-slate-50 p-4 overflow-auto" style={{ maxHeight: 400 }}>
                          {typeof apiResponse === 'object' && '__html' in apiResponse ? (
                            <div dangerouslySetInnerHTML={apiResponse} />
                          ) : (
                            <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{apiResponse}</pre>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                        <Upload className="w-8 h-8 text-indigo-500" />
                      </div>
                      <h3 className="text-lg font-semibold text-slate-900 mb-2">Upload NRC Feature File</h3>
                      <p className="text-slate-500 max-w-sm mb-6">Drag and drop your CSV or Excel file here, or click the button below to browse your files.</p>
                      <button className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-200" onClick={() => fileInputRef.current?.click()}>Select File</button>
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
                  <button onClick={handleDownloadTemplate} className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl font-medium hover:bg-slate-50 hover:border-slate-300 transition-colors shadow-sm">
                    <Download className="w-4 h-4" />
                    <span>Download Template</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}