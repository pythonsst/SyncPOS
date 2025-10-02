import { useState, useEffect } from "preact/hooks";
import { cleanPrintingService, type PrintJob } from "@/infra/printing/CleanPrintingService";
import { notify } from "@/app/components/Toast";

export default function OfflinePrintQueue() {
  const [printJobs, setPrintJobs] = useState<PrintJob[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);
  const [printingStatus, setPrintingStatus] = useState(cleanPrintingService.getStatus());

  useEffect(() => {
    const updateStatus = () => {
      const status = cleanPrintingService.getStatus();
      setPrintingStatus(status);
      setPrintJobs(status.currentPrintingJobs);
    };

    // Initial update
    updateStatus();

    // Subscribe to status changes
    const statusSignal = cleanPrintingService.getStatusSignal();
    const unsubscribe = statusSignal.subscribe(updateStatus);

    // Update every second
    const interval = setInterval(updateStatus, 1000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, []);

  const handleRetryJob = async (jobId: string) => {
    try {
      await cleanPrintingService.retryJob(jobId);
      notify("Print job retried", "success");
    } catch (error) {
      notify(`Failed to retry job: ${error}`, "error");
    }
  };

  const handleCancelJob = async (jobId: string) => {
    try {
      await cleanPrintingService.cancelJob(jobId);
      notify("Print job cancelled", "info");
    } catch (error) {
      notify(`Failed to cancel job: ${error}`, "error");
    }
  };

  const getJobTypeIcon = (type: string) => {
    switch (type) {
      case 'receipt': return '🧾';
      case 'kitchen': return '🍳';
      case 'bar': return '🍺';
      default: return '🖨️';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'queued': return '#F59E0B';
      case 'printing': return '#0ea5e9';
      case 'done': return '#10B981';
      case 'error': return '#EF4444';
      default: return '#6B7280';
    }
  };

  const totalJobs = printingStatus.queuedJobs + printingStatus.printingJobs;
  const hasActiveJobs = totalJobs > 0;

  return (
    <div style={{
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      zIndex: 1000,
      maxWidth: '400px',
      minWidth: '320px'
    }}>
      {/* Main Status Card */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        style={{
          background: hasActiveJobs 
            ? 'linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%)'
            : 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
          color: 'white',
          padding: '16px 20px',
          borderRadius: '16px',
          cursor: 'pointer',
          boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          border: '1px solid rgba(255,255,255,0.2)',
          backdropFilter: 'blur(10px)',
          transform: isExpanded ? 'translateY(-4px)' : 'translateY(0)',
          animation: hasActiveJobs ? 'pulse 2s ease-in-out infinite' : 'none'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              fontSize: '24px',
              animation: printingStatus.isAnyPrinterBusy ? 'spin 2s linear infinite' : 'none'
            }}>
              🖨️
            </div>
            <div>
              <div style={{ fontSize: '16px', fontWeight: '700', marginBottom: '2px' }}>
                Print Queue
              </div>
              <div style={{ fontSize: '13px', opacity: 0.9 }}>
                {hasActiveJobs 
                  ? `${totalJobs} job${totalJobs !== 1 ? 's' : ''} ${printingStatus.isAnyPrinterBusy ? 'printing' : 'queued'}`
                  : 'All printers idle'
                }
              </div>
            </div>
          </div>
          
          <div style={{
            fontSize: '18px',
            transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.3s ease'
          }}>
            ▼
          </div>
        </div>
      </div>

      {/* Expanded Queue Details */}
      {isExpanded && (
        <div style={{
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(20px)',
          borderRadius: '16px',
          marginTop: '8px',
          border: '1px solid rgba(0,0,0,0.1)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
          maxHeight: '400px',
          overflow: 'hidden'
        }}>
          {/* Status Summary */}
          <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '24px', fontWeight: '800', color: '#F59E0B' }}>
                  {printingStatus.queuedJobs}
                </div>
                <div style={{ fontSize: '12px', color: '#6B7280', fontWeight: '600' }}>
                  QUEUED
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '24px', fontWeight: '800', color: '#0EA5E9' }}>
                  {printingStatus.printingJobs}
                </div>
                <div style={{ fontSize: '12px', color: '#6B7280', fontWeight: '600' }}>
                  PRINTING
                </div>
              </div>
            </div>
          </div>

          {/* Job List */}
          <div style={{ maxHeight: '240px', overflowY: 'auto' }}>
            {printJobs.length === 0 ? (
              <div style={{
                padding: '32px 20px',
                textAlign: 'center',
                color: '#6B7280'
              }}>
                <div style={{ fontSize: '48px', marginBottom: '12px', opacity: 0.5 }}>
                  ✅
                </div>
                <div style={{ fontSize: '16px', fontWeight: '600' }}>
                  No active print jobs
                </div>
                <div style={{ fontSize: '14px', marginTop: '4px' }}>
                  All printers are ready
                </div>
              </div>
            ) : (
              printJobs.map((job) => (
                <div
                  key={job.id}
                  style={{
                    padding: '16px 20px',
                    borderBottom: '1px solid rgba(0,0,0,0.05)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                    <div style={{ fontSize: '20px' }}>
                      {getJobTypeIcon(job.type)}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{
                        fontSize: '14px',
                        fontWeight: '600',
                        color: '#111827',
                        marginBottom: '2px'
                      }}>
                        Order #{job.orderId.slice(0, 8)}
                      </div>
                      <div style={{
                        fontSize: '12px',
                        color: '#6B7280',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}>
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: '12px',
                          background: getStatusColor(job.status) + '20',
                          color: getStatusColor(job.status),
                          fontSize: '11px',
                          fontWeight: '600',
                          textTransform: 'uppercase'
                        }}>
                          {job.status}
                        </span>
                        <span>•</span>
                        <span>{new Date(job.createdAt).toLocaleTimeString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* Job Actions */}
                  {job.status === 'error' && (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRetryJob(job.id);
                        }}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          border: 'none',
                          background: '#10B981',
                          color: 'white',
                          fontSize: '12px',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        Retry
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCancelJob(job.id);
                        }}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          border: 'none',
                          background: '#EF4444',
                          color: 'white',
                          fontSize: '12px',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.8; }
        }
        
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}