import { useState, useRef } from 'react';
import { Camera, Upload, X, Check, Clock } from 'lucide-react';
import { orderService } from '@/services/orderService';

interface DeliveryProofUploadProps {
  orderId: string;
  onSuccess: () => void;
}

export default function DeliveryProofUpload({ orderId, onSuccess }: DeliveryProofUploadProps) {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setError('Only JPG, JPEG, and PNG images are allowed');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be less than 5MB');
      return;
    }
    setSelectedImage(file);
    setPreview(URL.createObjectURL(file));
    setError(null);
  };

  const handleUpload = async () => {
    if (!selectedImage) return;
    setUploading(true);
    setError(null);
    try {
      await orderService.uploadDeliveryProof(orderId, selectedImage);
      setUploaded(true);
      onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to upload delivery proof');
    } finally {
      setUploading(false);
    }
  };

  const clearSelection = () => {
    setSelectedImage(null);
    setPreview(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (uploaded) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
        <Clock className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-amber-700">Delivery proof uploaded successfully</p>
          <p className="text-sm text-amber-600 mt-1">Waiting for admin to mark as delivered</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <Camera className="w-5 h-5" />
        Upload Delivery Proof
      </h3>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
          {error}
        </div>
      )}

      {!preview ? (
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png"
            capture="environment"
            onChange={handleImageSelect}
            className="hidden"
            id="delivery-proof-input"
          />
          <label
            htmlFor="delivery-proof-input"
            className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-lg p-8 cursor-pointer hover:border-blue-500 transition-colors"
          >
            <Upload className="w-12 h-12 text-gray-400 mb-3" />
            <p className="text-sm font-medium text-gray-700 mb-1">Click to upload photo</p>
            <p className="text-xs text-gray-500">PNG, JPG up to 5MB</p>
          </label>
        </div>
      ) : (
        <div>
          <div className="relative mb-4">
            <img
              src={preview}
              alt="Delivery proof preview"
              className="w-full h-64 object-cover rounded-lg"
            />
            <button
              onClick={clearSelection}
              className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full hover:bg-red-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <button
            onClick={handleUpload}
            disabled={uploading}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {uploading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Check className="w-5 h-5" />
                Upload Delivery Proof
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
