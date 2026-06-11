import { useState, useEffect } from 'react';
import { Save, X } from 'lucide-react';
import { projectStorage } from '@/lib/projectStorage';
import { useCanvasStore } from '@/store/canvasStore';
import type { Project } from '@/types';

interface SaveProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: (project: Project) => void;
}

export default function SaveProjectModal({ isOpen, onClose, onSaved }: SaveProjectModalProps) {
  const serializeProjectData = useCanvasStore((s) => s.serializeProjectData);
  const currentProjectId = useCanvasStore((s) => s.currentProjectId);
  const currentProjectName = useCanvasStore((s) => {
    if (!s.currentProjectId) return '';
    const project = projectStorage.getProjectById(s.currentProjectId);
    return project?.name || '';
  });

  const [projectName, setProjectName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (currentProjectId && currentProjectName) {
        setProjectName(currentProjectName);
      } else {
        const now = new Date();
        const dateStr = now.toLocaleDateString('zh-CN', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        });
        const timeStr = now.toLocaleTimeString('zh-CN', {
          hour: '2-digit',
          minute: '2-digit',
        });
        setProjectName(`未命名项目 ${dateStr} ${timeStr}`);
      }
    }
  }, [isOpen, currentProjectId, currentProjectName]);

  const handleSave = async () => {
    if (!projectName.trim()) {
      alert('请输入项目名称');
      return;
    }

    setIsSaving(true);
    try {
      const projectData = serializeProjectData();
      const project = projectStorage.saveProject(
        projectData,
        projectName.trim(),
        currentProjectId || undefined
      );
      onSaved?.(project);
      onClose();
    } catch (error) {
      console.error('保存项目失败:', error);
      alert('保存失败，请稍后重试。');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-[420px] rounded-2xl bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100">
              <Save className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-800">保存项目</h3>
              <p className="text-xs text-gray-500">
                {currentProjectId ? '更新现有项目' : '保存为新项目'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-5">
          <label className="mb-1.5 block text-xs font-medium text-gray-600">
            项目名称
          </label>
          <input
            type="text"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="输入项目名称"
            autoFocus
            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition-colors focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleSave();
              }
            }}
          />
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            取消
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving || !projectName.trim()}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 transition-all hover:bg-blue-600 hover:shadow-blue-500/35 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {isSaving ? '保存中...' : '保存'}
          </button>
        </div>
      </div>
    </div>
  );
}
