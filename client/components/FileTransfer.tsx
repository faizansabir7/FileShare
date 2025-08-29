import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Upload, 
  Download, 
  FileText, 
  Check, 
  X, 
  AlertCircle,
  Trash2,
  User
} from "lucide-react";

interface FileTransfer {
  id: string;
  file?: File;
  offer: {
    id: string;
    fileName: string;
    fileSize: number;
    fileType: string;
    fromUserId: string;
    fromUserName: string;
    toUserId?: string;
    roomCode?: string;
    timestamp: Date;
  };
  progress: number;
  status: 'pending' | 'accepted' | 'declined' | 'transferring' | 'completed' | 'error';
  isIncoming: boolean;
  error?: string;
}

interface FileTransferProps {
  transfers: FileTransfer[];
  onSendFile: (file: File, targetUserId?: string) => void;
  onAcceptTransfer: (transferId: string) => void;
  onDeclineTransfer: (transferId: string) => void;
  onRemoveTransfer: (transferId: string) => void;
  isConnected: boolean;
}

export function FileTransfer({ 
  transfers, 
  onSendFile, 
  onAcceptTransfer, 
  onDeclineTransfer, 
  onRemoveTransfer,
  isConnected 
}: FileTransferProps) {
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleFileSelect = (files: FileList | null) => {
    if (!files) return;
    
    Array.from(files).forEach(file => {
      if (file.size > 10 * 1024 * 1024 * 1024) { // 10GB limit
        alert(`File ${file.name} is too large. Maximum size is 10GB.`);
        return;
      }
      onSendFile(file);
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-700';
      case 'accepted': return 'bg-blue-100 text-blue-700';
      case 'transferring': return 'bg-purple-100 text-purple-700';
      case 'completed': return 'bg-green-100 text-green-700';
      case 'declined': return 'bg-red-100 text-red-700';
      case 'error': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <Check className="h-4 w-4" />;
      case 'declined': return <X className="h-4 w-4" />;
      case 'error': return <AlertCircle className="h-4 w-4" />;
      default: return null;
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Upload Area */}
      <div className="p-6">
        <Card className="border-0 shadow-md">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-xl">Send Files</CardTitle>
            <CardDescription>
              Share files directly with devices on your local network
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer ${
                dragOver
                  ? 'border-indigo-400 bg-indigo-50'
                  : isConnected
                  ? 'border-gray-300 hover:border-indigo-400 hover:bg-indigo-50'
                  : 'border-gray-200 bg-gray-50 cursor-not-allowed'
              }`}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => isConnected && fileInputRef.current?.click()}
            >
              <Upload className={`h-12 w-12 mx-auto mb-4 ${
                isConnected ? 'text-gray-400' : 'text-gray-300'
              }`} />
              <p className={`text-lg font-medium mb-2 ${
                isConnected ? 'text-gray-700' : 'text-gray-400'
              }`}>
                {isConnected 
                  ? 'Drop files here or click to browse'
                  : 'Connect to a chat room to send files'
                }
              </p>
              <p className={`text-sm ${
                isConnected ? 'text-gray-500' : 'text-gray-400'
              }`}>
                Support for any file type, up to 10GB per transfer
              </p>
            </div>
            
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => handleFileSelect(e.target.files)}
              disabled={!isConnected}
            />
          </CardContent>
        </Card>
      </div>

      {/* Transfer List */}
      <div className="flex-1 px-6 pb-6">
        <Card className="border-0 shadow-md h-full">
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <Download className="h-5 w-5" />
              File Transfers
            </CardTitle>
            <CardDescription>
              Track your file uploads and downloads
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 p-0">
            <ScrollArea className="h-80">
              {transfers.length === 0 ? (
                <div className="p-6 text-center text-gray-500">
                  <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No file transfers yet</p>
                  <p className="text-sm mt-1">Upload files or receive them from other users</p>
                </div>
              ) : (
                <div className="p-4 space-y-4">
                  {transfers.map((transfer) => (
                    <div
                      key={transfer.id}
                      className="border rounded-lg p-4 bg-white hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-start gap-3 flex-1">
                          <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                            {transfer.isIncoming ? (
                              <Download className="h-5 w-5 text-blue-600" />
                            ) : (
                              <Upload className="h-5 w-5 text-blue-600" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-900 truncate">
                              {transfer.offer.fileName}
                            </p>
                            <p className="text-sm text-gray-500">
                              {formatFileSize(transfer.offer.fileSize)}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <User className="h-3 w-3 text-gray-400" />
                              <span className="text-xs text-gray-500">
                                {transfer.isIncoming 
                                  ? `From ${transfer.offer.fromUserName}`
                                  : `To: Everyone`
                                }
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Badge 
                            variant="secondary" 
                            className={getStatusColor(transfer.status)}
                          >
                            {getStatusIcon(transfer.status)}
                            <span className="ml-1 capitalize">{transfer.status}</span>
                          </Badge>
                          
                          {(transfer.status === 'completed' || transfer.status === 'declined' || transfer.status === 'error') && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onRemoveTransfer(transfer.id)}
                              className="h-8 w-8 p-0 text-gray-400 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>

                      {transfer.status === 'transferring' && (
                        <div className="mb-3">
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-gray-600">Progress</span>
                            <span className="text-gray-600">{Math.round(transfer.progress)}%</span>
                          </div>
                          <Progress value={transfer.progress} className="h-2" />
                        </div>
                      )}

                      {transfer.error && (
                        <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-sm text-red-700">
                          {transfer.error}
                        </div>
                      )}

                      {transfer.isIncoming && transfer.status === 'pending' && (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => onAcceptTransfer(transfer.id)}
                            className="bg-green-500 hover:bg-green-600"
                          >
                            <Check className="h-4 w-4 mr-2" />
                            Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onDeclineTransfer(transfer.id)}
                            className="text-red-600 border-red-200 hover:bg-red-50"
                          >
                            <X className="h-4 w-4 mr-2" />
                            Decline
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
