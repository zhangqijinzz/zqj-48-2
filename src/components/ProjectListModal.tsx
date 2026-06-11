import { useState, useEffect } from 'react';
import { FolderOpen, X, Pencil, Trash2, Plus, FileText, Clock, Check, X as XIcon } from 'lucide-react';
import { projectStorage } from '@/lib/projectStorage';
import { useCanvasStore } from '@/store/canvasStore';
import type { Project } from '@/types';

interface ProjectListModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoad?: (project: Project) => void;
  onNewProject?: () => void;
}

function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return `今天 ${date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`;
  } else if (diffDays === 1) {
    return `昨天 ${date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`;
  } else if (diffDays < 7) {
    return `${diffDays}天前`;
  } else {
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  }
}

export default function ProjectListModal({ isOpen, onClose, onLoad, onNewProject }: ProjectListModalProps) {
  const loadProjectData = useCanvasStore((s) => s.loadProjectData);
  const setCurrentProjectId = useCanvasStore((s) => s.setCurrentProjectId);
  const resetToDefault = useCanvasStore((s) => s.resetToDefault);

  const [projects, setProjects] = useState<Project[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const refreshProjects = () => {
    setProjects(projectStorage.getAllProjects());
  };

  useEffect(() => {
    if (isOpen) {
      refreshProjects();
    }
  }, [isOpen]);

  const handleLoad = (project: Project) => {
    loadProjectData(project.data, project.id);
    onLoad?.(project);
    onClose();
  };

  const handleStartRename = (project: Project, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(project.id);
    setEditingName(project.name);
    setDeleteConfirmId(null);
  };

  const handleSaveRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!editingId || !editingName.trim()) return;

    const updated = projectStorage.updateProjectName(editingId, editingName.trim());
    if (updated) {
      refreshProjects();
    }
    setEditingId(null);
    setEditingName('');
  };

  const handleCancelRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(null);
    setEditingName('');
  };

  const handleStartDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteConfirmId(id);
    setEditingId(null);
  };

  const handleConfirmDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!deleteConfirmId) return;

    const currentProjectId = useCanvasStore.getState().currentProjectId;
    if (deleteConfirmId === currentProjectId) {
      setCurrentProjectId(null);
    }

    projectStorage.deleteProject(deleteConfirmId);
    refreshProjects();
    setDeleteConfirmId(null);
  };

  const handleCancelDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteConfirmId(null);
  };

  const handleNewProject = () => {
    resetToDefault();
    onNewProject?.();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex w-[560px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100">
              <FolderOpen className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-800">我的项目</h3>
              <p className="text-xs text-gray-500">共 {projects.length} 个项目</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50/50 px-5 py-3">
          <p className="text-xs text-gray-500">点击项目卡片加载到画布</p>
          <button
            onClick={handleNewProject}
            className="flex items-center gap-1.5 rounded-lg bg-blue-500 px-3 py-1.5 text-xs font-medium text-white shadow-md shadow-blue-500/20 transition-all hover:bg-blue-600 hover:shadow-blue-500/30"
          >
            <Plus className="h-3.5 w-3.5" />
            新建项目
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-3">
          {projects.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100">
                <FileText className="h-8 w-8 text-gray-300" />
              </div>
              <p className="mt-4 text-sm font-medium text-gray-600">暂无保存的项目</p>
              <p className="mt-1 text-xs text-gray-400">开始设计并保存你的第一个作品吧</p>
              <button
                onClick={handleNewProject}
                className="mt-6 flex items-center gap-1.5 rounded-xl bg-blue-500 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-blue-500/25 transition-all hover:bg-blue-600 hover:shadow-blue-500/35"
              >
                <Plus className="h-4 w-4" />
                开始创作
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {projects.map((project) => (
                <div
                  key={project.id}
                  className="group relative cursor-pointer rounded-xl border border-gray-200 bg-white p-4 transition-all hover:border-blue-300 hover:shadow-md"
                  onClick={() => handleLoad(project)}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-50 to-purple-50">
                      <FileText className="h-6 w-6 text-blue-500" />
                    </div>

                    <div className="min-w-0 flex-1">
                      {editingId === project.id ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            autoFocus
                            onClick={(e) => e.stopPropagation()}
                            onKeyDown={(e) => {
                              e.stopPropagation();
                              if (e.key === 'Enter') {
                                handleSaveRename(e as any);
                              } else if (e.key === 'Escape') {
                                handleCancelRename(e as any);
                              }
                            }}
                            className="w-full rounded-md border border-blue-400 bg-white px-2 py-1 text-sm font-semibold text-gray-800 outline-none focus:ring-2 focus:ring-blue-100"
                          />
                          <button
                            onClick={handleSaveRename}
                            className="flex h-7 w-7 items-center justify-center rounded-md bg-green-100 text-green-600 transition-colors hover:bg-green-200"
                            title="保存"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={handleCancelRename}
                            className="flex h-7 w-7 items-center justify-center rounded-md bg-gray-100 text-gray-500 transition-colors hover:bg-gray-200"
                            title="取消"
                          >
                            <XIcon className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <h4 className="truncate text-sm font-semibold text-gray-800">
                          {project.name}
                        </h4>
                      )}

                      {deleteConfirmId === project.id ? (
                        <div className="mt-1.5 flex items-center gap-2">
                          <span className="text-xs text-red-500">确定删除？</span>
                          <button
                            onClick={handleConfirmDelete}
                            className="rounded-md bg-red-500 px-2 py-0.5 text-[10px] font-medium text-white transition-colors hover:bg-red-600"
                          >
                            删除
                          </button>
                          <button
                            onClick={handleCancelDelete}
                            className="rounded-md bg-gray-200 px-2 py-0.5 text-[10px] font-medium text-gray-600 transition-colors hover:bg-gray-300"
                          >
                            取消
                          </button>
                        </div>
                      ) : (
                        <div className="mt-1 flex items-center gap-3 text-[11px] text-gray-400">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDate(project.updatedAt)}
                          </span>
                          <span>
                            {project.data.elements.length} 个元素
                          </span>
                          <span>
                            v{project.version}
                          </span>
                        </div>
                      )}
                    </div>

                    {editingId !== project.id && deleteConfirmId !== project.id && (
                      <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                        <button
                          onClick={(e) => handleStartRename(project, e)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
                          title="重命名"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={(e) => handleStartDelete(project.id, e)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500"
                          title="删除"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-gray-100 bg-gray-50/50 px-5 py-3 text-right">
          <button
            onClick={onClose}
            className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
