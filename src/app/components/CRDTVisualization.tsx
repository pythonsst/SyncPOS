import { useEffect, useState } from "preact/hooks";
import { crdtManager } from "@/core/CRDT";
import { db } from "@/infra/storage/db";
import { cleanPrintingService } from "@/infra/printing/CleanPrintingService";

interface ConflictEvent {
  id: string;
  timestamp: number;
  type: 'concurrent_update' | 'delete_update' | 'create_create';
  resolution: 'local_wins' | 'remote_wins' | 'merged' | 'manual_required';
  field: string;
  devices: string[];
}

interface PrintJob {
  id: string;
  type: 'receipt' | 'kitchen' | 'bar';
  priority: 1 | 2 | 3; // Fixed to match database schema
  status: 'queued' | 'printing' | 'done' | 'error' | 'conflict';
  orderId: string;
  createdAt: number;
  deviceId: string;
  attempts: number;
}

export default function CRDTVisualization() {
  const [conflictHistory, setConflictHistory] = useState<ConflictEvent[]>([]);
  const [printQueue, setPrintQueue] = useState<PrintJob[]>([]);
  const [vectorClock, setVectorClock] = useState<{ [deviceId: string]: number }>({});
  const [activeTab, setActiveTab] = useState<'conflicts' | 'printing' | 'vector'>('conflicts');

  useEffect(() => {
    // Load conflict history
    const loadConflictHistory = () => {
      try {
        const conflicts = crdtManager.getRecentConflicts(10).map(conflict => ({
          id: conflict.id,
          timestamp: conflict.timestamp,
          type: (conflict as any).conflictType || 'concurrent_update',
          resolution: (conflict as any).resolution || 'merged',
          field: (conflict as any).field || 'unknown',
          devices: ['local_device', 'remote_device']
        }));
        setConflictHistory(conflicts);
      } catch (error) {
        console.warn('Error loading conflict history:', error);
        setConflictHistory([]);
      }
    };

    // Load print queue
    const loadPrintQueue = async () => {
      try {
        const jobs = await db.print_jobs
          .orderBy('priority')
          .reverse()
          .limit(20)
          .toArray();
        
        setPrintQueue(jobs.map(job => ({
          id: job.id,
          type: job.type,
          priority: job.priority,
          status: job.status,
          orderId: job.orderId,
          createdAt: job.createdAt,
          deviceId: job.deviceId || 'unknown',
          attempts: job.attempts
        })));
      } catch (error) {
        console.warn('Error loading print queue:', error);
        setPrintQueue([]);
      }
    };

    // Load vector clock
    const loadVectorClock = () => {
      try {
        const stats = crdtManager.getStats();
        setVectorClock(stats.vectorClock || {});
      } catch (error) {
        console.warn('Error loading vector clock:', error);
        setVectorClock({});
      }
    };

    loadConflictHistory();
    loadPrintQueue();
    loadVectorClock();

    // Set up real-time updates
    const conflictUnsubscribe = () => {}; // Simplified for now
    const printInterval = setInterval(loadPrintQueue, 2000);
    const clockInterval = setInterval(loadVectorClock, 5000);

    return () => {
      conflictUnsubscribe();
      clearInterval(printInterval);
      clearInterval(clockInterval);
    };
  }, []);

  const getConflictColor = (resolution: string) => {
    switch (resolution) {
      case 'local_wins': return '#10b981';
      case 'remote_wins': return '#0ea5e9';
      case 'merged': return '#f59e0b';
      case 'manual_required': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getPriorityColor = (priority: number) => {
    switch (priority) {
      case 3: return '#ef4444'; // High priority (red)
      case 2: return '#f59e0b'; // Medium priority (orange)
      case 1: return '#10b981'; // Low priority (green)
      default: return '#6b7280';
    }
  };


  const getStatusColor = (status: string) => {
    switch (status) {
      case 'queued': return '#f59e0b';
      case 'printing': return '#0ea5e9';
      case 'done': return '#10b981';
      case 'error': return '#ef4444';
      case 'conflict': return '#8b5cf6';
      default: return '#6b7280';
    }
  };

  const clearPrintJobs = async () => {
    try {
      await db.print_jobs.clear();
      console.log('✅ Cleared all print jobs');
      setPrintQueue([]);
    } catch (error) {
      console.error('❌ Error clearing print jobs:', error);
    }
  };

  const completeStuckJobs = async () => {
    try {
      await cleanPrintingService.completeAllPrintingJobs();
      // Refresh the queue
      setTimeout(async () => {
        try {
          const jobs = await db.print_jobs
            .orderBy('priority')
            .reverse()
            .limit(20)
            .toArray();
          
          setPrintQueue(jobs.map(job => ({
            id: job.id,
            type: job.type,
            priority: job.priority,
            status: job.status,
            orderId: job.orderId,
            createdAt: job.createdAt,
            deviceId: job.deviceId || 'unknown',
            attempts: job.attempts
          })));
        } catch (error) {
          console.warn('Error refreshing print queue:', error);
        }
      }, 500);
    } catch (error) {
      console.error('❌ Error completing stuck jobs:', error);
    }
  };

  return (
    <div style={{
      background: "white",
      borderRadius: "20px",
      padding: "24px",
      boxShadow: "0 8px 32px rgba(0,0,0,0.08)",
      marginBottom: "24px"
    }}>
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: "24px",
        flexWrap: "wrap",
        gap: "16px"
      }}>
        <h2 style={{
          margin: 0,
          fontSize: "1.5rem",
          fontWeight: "800",
          color: "#1f2937",
          display: "flex",
          alignItems: "center",
          gap: "12px"
        }}>
          📊 System Architecture Visualization
        </h2>

        {/* Action Buttons */}
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            onClick={completeStuckJobs}
            style={{
              padding: "8px 16px",
              background: "linear-gradient(135deg, #10b981, #059669)",
              color: "white",
              border: "none",
              borderRadius: "8px",
              fontSize: "14px",
              fontWeight: "600",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px"
            }}
          >
            ✅ Complete Stuck Jobs
          </button>
          
          <button
            onClick={clearPrintJobs}
            style={{
              padding: "8px 16px",
              background: "linear-gradient(135deg, #ef4444, #dc2626)",
              color: "white",
              border: "none",
              borderRadius: "8px",
              fontSize: "14px",
              fontWeight: "600",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px"
            }}
          >
            🧹 Clear All Jobs
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div style={{
        display: "flex",
        background: "#f1f5f9",
        borderRadius: "12px",
        padding: "4px",
        marginBottom: "24px",
        flexWrap: "wrap",
        gap: "4px"
      }}>
        {[
          { key: 'conflicts', label: '⚔️ CRDT Conflicts', count: conflictHistory.length },
          { key: 'printing', label: '🖨️ Print Queue', count: printQueue.length },
          { key: 'vector', label: '🕐 Vector Clock', count: Object.keys(vectorClock).length }
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              border: "none",
              background: activeTab === tab.key ? "white" : "transparent",
              color: activeTab === tab.key ? "#0ea5e9" : "#6b7280",
              fontWeight: activeTab === tab.key ? "700" : "500",
              fontSize: "14px",
              cursor: "pointer",
              transition: "all 0.2s ease",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              boxShadow: activeTab === tab.key ? "0 2px 8px rgba(0,0,0,0.1)" : "none"
            }}
          >
            {tab.label}
            <span style={{
              background: activeTab === tab.key ? "#0ea5e9" : "#9ca3af",
              color: "white",
              borderRadius: "10px",
              padding: "2px 6px",
              fontSize: "12px",
              fontWeight: "600"
            }}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* CRDT Conflicts Visualization */}
      {activeTab === 'conflicts' && (
        <div>
          <div style={{
            background: "#f9fafb",
            borderRadius: "12px",
            padding: "16px"
          }}>
            <h4 style={{
              margin: "0 0 16px 0",
              fontSize: "1rem",
              fontWeight: "700",
              color: "#374151"
            }}>
              CRDT Conflict Resolution System
            </h4>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {conflictHistory.length === 0 ? (
                <div style={{
                  textAlign: "center",
                  padding: "40px",
                  color: "#6b7280",
                  fontSize: "14px"
                }}>
                  <div style={{ fontSize: "48px", marginBottom: "12px" }}>✨</div>
                  <div style={{ fontWeight: "600", marginBottom: "4px" }}>No Conflicts Detected</div>
                  <div>CRDT system is working smoothly</div>
                </div>
              ) : (
                conflictHistory.map((conflict) => (
                  <div key={conflict.id} style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    padding: "12px",
                    background: "white",
                    borderRadius: "8px",
                    border: `2px solid ${getConflictColor(conflict.resolution)}20`
                  }}>
                    <div style={{
                      width: "8px",
                      height: "8px",
                      borderRadius: "50%",
                      background: getConflictColor(conflict.resolution)
                    }} />
                    
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                        <span style={{ fontWeight: "600", color: "#1f2937" }}>
                          {conflict.type.replace('_', ' ')}
                        </span>
                        <span style={{ fontSize: "12px", color: "#6b7280" }}>
                          Field: {conflict.field}
                        </span>
                      </div>
                      <div style={{ fontSize: "12px", color: "#6b7280" }}>
                        Devices: {conflict.devices.join(' ↔ ')} • 
                        {new Date(conflict.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                    
                    <div style={{
                      padding: "4px 8px",
                      borderRadius: "12px",
                      background: getConflictColor(conflict.resolution),
                      color: "white",
                      fontSize: "11px",
                      fontWeight: "600",
                      textTransform: "uppercase"
                    }}>
                      {conflict.resolution.replace('_', ' ')}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Printing Priority Queue Visualization */}
      {activeTab === 'printing' && (
        <div>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "16px",
            marginBottom: "24px"
          }}>
            {/* Priority Distribution */}
            {[
              { priority: 3, label: "High Priority", color: "#ef4444", count: printQueue.filter(j => j.priority === 3).length },
              { priority: 2, label: "Medium Priority", color: "#f59e0b", count: printQueue.filter(j => j.priority === 2).length },
              { priority: 1, label: "Low Priority", color: "#10b981", count: printQueue.filter(j => j.priority === 1).length }
            ].map(priority => (
              <div key={priority.priority} style={{
                background: "white",
                borderRadius: "12px",
                padding: "16px",
                textAlign: "center",
                border: `2px solid ${priority.color}20`
              }}>
                <div style={{
                  width: "40px",
                  height: "40px",
                  borderRadius: "50%",
                  background: priority.color,
                  color: "white",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "18px",
                  fontWeight: "700",
                  margin: "0 auto 12px"
                }}>
                  {priority.count}
                </div>
                <div style={{
                  fontWeight: "600",
                  color: "#1f2937",
                  marginBottom: "4px"
                }}>
                  {priority.label}
                </div>
                <div style={{
                  fontSize: "12px",
                  color: "#6b7280"
                }}>
                  Priority {priority.priority}
                </div>
              </div>
            ))}
          </div>

          {/* Current Print Queue */}
          <div style={{
            background: "#f9fafb",
            borderRadius: "12px",
            padding: "16px"
          }}>
            <h4 style={{
              margin: "0 0 16px 0",
              fontSize: "1rem",
              fontWeight: "700",
              color: "#374151"
            }}>
              Current Print Queue (Priority Order)
            </h4>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "300px", overflowY: "auto" }}>
              {printQueue.map((job) => (
                <div key={job.id} style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  padding: "12px",
                  background: "white",
                  borderRadius: "8px",
                  border: `2px solid ${getPriorityColor(job.priority)}20`
                }}>
                  <div style={{
                    width: "24px",
                    height: "24px",
                    borderRadius: "50%",
                    background: getPriorityColor(job.priority),
                    color: "white",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "12px",
                    fontWeight: "700"
                  }}>
                    {job.priority}
                  </div>
                  
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                      <span style={{ fontSize: "16px" }}>
                        {job.type === 'receipt' ? '🧾' : job.type === 'kitchen' ? '🍳' : '🍺'}
                      </span>
                      <span style={{ fontWeight: "600", color: "#1f2937" }}>
                        {job.type.toUpperCase()}
                      </span>
                      <span style={{ fontSize: "12px", color: "#6b7280" }}>
                        Order: {job.orderId.slice(0, 8)}
                      </span>
                    </div>
                    <div style={{ fontSize: "12px", color: "#6b7280" }}>
                      Device: {job.deviceId.slice(0, 12)} • 
                      {new Date(job.createdAt).toLocaleTimeString()} • 
                      Attempts: {job.attempts}
                    </div>
                  </div>
                  
                  <div style={{
                    padding: "4px 8px",
                    borderRadius: "12px",
                    background: getStatusColor(job.status),
                    color: "white",
                    fontSize: "11px",
                    fontWeight: "600",
                    textTransform: "uppercase"
                  }}>
                    {job.status}
                  </div>
                </div>
              ))}
              
              {printQueue.length === 0 && (
                <div style={{
                  textAlign: "center",
                  padding: "40px",
                  color: "#6b7280",
                  fontSize: "14px"
                }}>
                  <div style={{ fontSize: "48px", marginBottom: "12px" }}>🖨️</div>
                  <div style={{ fontWeight: "600", marginBottom: "4px" }}>Print Queue Empty</div>
                  <div>All print jobs completed</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Vector Clock Visualization */}
      {activeTab === 'vector' && (
        <div>
          <div style={{
            background: "linear-gradient(135deg, #ede9fe 0%, #ddd6fe 100%)",
            borderRadius: "16px",
            padding: "20px",
            border: "1px solid #8b5cf620",
            marginBottom: "20px"
          }}>
            <h3 style={{
              margin: "0 0 16px 0",
              fontSize: "1.125rem",
              fontWeight: "700",
              color: "#5b21b6"
            }}>
              Distributed System Vector Clock
            </h3>
            
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "12px"
            }}>
              {Object.entries(vectorClock).map(([deviceId, timestamp]) => (
                <div key={deviceId} style={{
                  background: "rgba(255,255,255,0.8)",
                  borderRadius: "12px",
                  padding: "16px",
                  textAlign: "center"
                }}>
                  <div style={{
                    fontSize: "24px",
                    marginBottom: "8px"
                  }}>
                    📱
                  </div>
                  <div style={{
                    fontWeight: "700",
                    color: "#1f2937",
                    marginBottom: "4px",
                    fontSize: "14px"
                  }}>
                    {deviceId.slice(0, 12)}...
                  </div>
                  <div style={{
                    fontSize: "20px",
                    fontWeight: "800",
                    color: "#8b5cf6"
                  }}>
                    {timestamp}
                  </div>
                  <div style={{
                    fontSize: "12px",
                    color: "#6b7280",
                    marginTop: "4px"
                  }}>
                    Lamport Clock
                  </div>
                </div>
              ))}
              
              {Object.keys(vectorClock).length === 0 && (
                <div style={{
                  gridColumn: "1 / -1",
                  textAlign: "center",
                  padding: "40px",
                  color: "#6b7280"
                }}>
                  <div style={{ fontSize: "48px", marginBottom: "12px" }}>⏰</div>
                  <div style={{ fontWeight: "600", marginBottom: "4px" }}>No Vector Clock Data</div>
                  <div>System initializing...</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
