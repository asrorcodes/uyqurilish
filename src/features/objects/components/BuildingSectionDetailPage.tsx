import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  X,
  Upload,
  FileText,
  Image as ImageIcon,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAppToast } from '@/components/common/Toast';
import { buildingsGet } from '../api/buildingApi';
import type { BuildingItem } from '../types/building';
import {
  getBuildingSectionsByBuildingId,
} from '@/shared/common/buildingSectionApi';
import type { BuildingSection } from '@/types/buildSection';

const BuildingSectionDetailPage = () => {
  const { id, sectionId } = useParams<{ id: string; sectionId: string }>();
  const navigate = useNavigate();
  const toast = useAppToast();

  const buildingId = id ? parseInt(id) : null;
  const sectionIdNum = sectionId ? parseInt(sectionId) : null;

  // States
  const [building, setBuilding] = useState<BuildingItem | null>(null);
  const [section, setSection] = useState<BuildingSection | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [documentCount, setDocumentCount] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  // Load building and section
  useEffect(() => {
    const loadData = async () => {
      if (!buildingId || !sectionIdNum) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        // Load building
        const buildingResponse = await buildingsGet({
          page: 0,
          size: 1000,
        });
        const foundBuilding = buildingResponse.data?.find((b) => b.id === buildingId);
        
        if (!foundBuilding) {
          setError('Obyekt topilmadi');
          setLoading(false);
          return;
        }
        setBuilding(foundBuilding);

        // Load sections
        const sectionsResponse = await getBuildingSectionsByBuildingId(buildingId);
        const foundSection = sectionsResponse.data?.find((s) => s.id === sectionIdNum);
        
        if (!foundSection) {
          setError('Bo\'lim topilmadi');
          setLoading(false);
          return;
        }
        setSection(foundSection);

        // TODO: Load document count from API
        setDocumentCount(0);
      } catch (error: any) {
        console.error('Error loading data:', error);
        setError(error?.message || 'Ma\'lumot yuklashda xatolik');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [buildingId, sectionIdNum]);

  const handleFileUpload = async (_file: File) => {
    // TODO: Implement file upload API
    toast.success('Muvaffaqiyatli', 'Fayl muvaffaqiyatli yuklandi');
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFileUpload(e.dataTransfer.files[0]);
      }
    },
    []
  );

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileUpload(e.target.files[0]);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Yuklanmoqda...</p>
        </div>
      </div>
    );
  }

  if (error || !building || !section) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center text-red-600">
          <p className="text-lg font-semibold mb-2">Xatolik yuz berdi</p>
          <p>{error || 'Ma\'lumot topilmadi'}</p>
          <Button onClick={() => navigate(`/objects/${buildingId}`)} className="mt-4">
            Orqaga
          </Button>
        </div>
      </div>
    );
  }

  // TODO: Get files from API
  const files = [
    { id: 1, name: 'Shartnoma_274 (2).pdf', size: 3252224, type: 'pdf', url: '' },
    { id: 2, name: 'IMG_3924.HEIC', size: 3774873, type: 'image', url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=400&h=300&fit=crop' },
  ];

  return (
    <div className="w-full h-full flex flex-col bg-white overflow-y-auto">
      {/* Header */}
      <div className="flex-shrink-0 border-b bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(`/objects/${buildingId}`)}
              className="p-2"
            >
              <X size={20} />
            </Button>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Link to="/objects" className="hover:text-gray-900">
                Buildings
              </Link>
              <span>/</span>
              <Link to={`/objects/${buildingId}`} className="hover:text-gray-900">
                {building.name}
              </Link>
              <span>/</span>
              <span className="text-gray-900 font-medium">{section.name}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-6 space-y-6">
        {/* Title and Document Count */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {section.name}
          </h1>
          <p className="text-gray-600">
            {documentCount} documents
          </p>
        </div>

        {/* File Upload Area */}
        <div>
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
              dragActive
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-300 bg-gray-50'
            }`}
          >
            <input
              type="file"
              id="file-upload"
              className="hidden"
              onChange={handleFileInput}
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.heic"
              multiple
            />
            <label
              htmlFor="file-upload"
              className="cursor-pointer flex flex-col items-center gap-3"
            >
              <Upload
                className={`${dragActive ? 'text-blue-500' : 'text-gray-400'}`}
                size={48}
              />
              <div>
                <p className="text-sm font-medium text-gray-700">
                  Drop files here or click to upload
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  PDF, Images, Documents
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* Files Grid */}
        {files.length > 0 && (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {files.map((file) => (
                <div
                  key={file.id}
                  className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  {file.type === 'image' ? (
                    <div className="relative group">
                      {file.url ? (
                        <img
                          src={file.url}
                          alt={file.name}
                          className="w-full h-48 object-cover rounded-lg mb-3"
                        />
                      ) : (
                        <div className="w-full h-48 bg-gray-100 rounded-lg flex items-center justify-center mb-3">
                          <ImageIcon className="text-gray-400" size={48} />
                        </div>
                      )}
                      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="bg-white/80 hover:bg-white text-red-600"
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="relative group">
                      <div className="w-full h-48 bg-gray-100 rounded-lg flex items-center justify-center mb-3">
                        <FileText className="text-gray-400" size={48} />
                      </div>
                      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="bg-white/80 hover:bg-white text-red-600"
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-medium text-gray-900 mb-1 truncate">
                      {file.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BuildingSectionDetailPage;

