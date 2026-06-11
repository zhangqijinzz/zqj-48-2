import type { Project, ProjectData, CanvasElement, ThemeId, ColorPalette } from '@/types';
import { PROJECT_VERSION } from '@/types';
import { themes } from '@/data/themes';
import { generateColorPalette } from '@/lib/colorUtils';

const STORAGE_KEY = 'canvas_journal_projects';

interface StorageData {
  projects: Project[];
}

type MigrationFn = (data: any) => any;

const migrations: Record<number, MigrationFn> = {};

const validateElement = (el: any): CanvasElement => {
  const defaultElement: CanvasElement = {
    id: `elem_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    type: 'sticky',
    x: 100,
    y: 100,
    width: 200,
    height: 150,
    rotation: 0,
    zIndex: 1,
    content: '',
    backgroundColor: '#FFFFFF',
    textColor: '#000000',
    borderColor: '#E5E7EB',
    borderWidth: 0,
    opacity: 1,
    fontSize: 14,
    fontFamily: 'sans-serif',
    borderRadius: 8,
    imageUrl: '',
    pattern: '',
    emoji: '⭐',
  };

  return {
    ...defaultElement,
    ...el,
    id: el.id || defaultElement.id,
    type: el.type || defaultElement.type,
    x: typeof el.x === 'number' ? el.x : defaultElement.x,
    y: typeof el.y === 'number' ? el.y : defaultElement.y,
    width: typeof el.width === 'number' ? el.width : defaultElement.width,
    height: typeof el.height === 'number' ? el.height : defaultElement.height,
    rotation: typeof el.rotation === 'number' ? el.rotation : defaultElement.rotation,
    zIndex: typeof el.zIndex === 'number' ? el.zIndex : defaultElement.zIndex,
  };
};

const validateColorPalette = (palette: any): ColorPalette => {
  const defaultPalette = generateColorPalette('#8B6914');
  return {
    primary: palette?.primary || defaultPalette.primary,
    secondary: palette?.secondary || defaultPalette.secondary,
    accent: palette?.accent || defaultPalette.accent,
    complementary: palette?.complementary || defaultPalette.complementary,
    analogous1: palette?.analogous1 || defaultPalette.analogous1,
    analogous2: palette?.analogous2 || defaultPalette.analogous2,
    triadic1: palette?.triadic1 || defaultPalette.triadic1,
    triadic2: palette?.triadic2 || defaultPalette.triadic2,
    neutralLight: palette?.neutralLight || defaultPalette.neutralLight,
    neutralDark: palette?.neutralDark || defaultPalette.neutralDark,
  };
};

const validateProjectData = (data: any): ProjectData => {
  const themeId = (data?.currentThemeId && themes[data.currentThemeId as ThemeId])
    ? data.currentThemeId as ThemeId
    : 'retro';
  const theme = themes[themeId];

  const elements = Array.isArray(data?.elements)
    ? data.elements.map(validateElement)
    : [];

  const nextZIndex = elements.length > 0
    ? Math.max(...elements.map((el) => el.zIndex)) + 1
    : 1;

  return {
    elements,
    selectedElementId: data?.selectedElementId || null,
    currentThemeId: themeId,
    colorPalette: validateColorPalette(data?.colorPalette),
    canvasBackground: data?.canvasBackground || theme.backgroundColor,
    canvasWidth: typeof data?.canvasWidth === 'number' ? data.canvasWidth : 800,
    canvasHeight: typeof data?.canvasHeight === 'number' ? data.canvasHeight : 1000,
    nextZIndex: typeof data?.nextZIndex === 'number' ? data.nextZIndex : nextZIndex,
  };
};

const migrateProject = (project: any): Project => {
  if (!project || typeof project !== 'object') {
    throw new Error('无效的项目数据');
  }

  let migrated = { ...project };

  if (typeof migrated.version !== 'number') {
    migrated.version = 1;
  }

  if (migrated.version > PROJECT_VERSION) {
    console.warn(`项目版本 ${migrated.version} 高于当前版本 ${PROJECT_VERSION}，可能存在兼容性问题`);
  }

  for (let v = migrated.version; v < PROJECT_VERSION; v++) {
    const migration = migrations[v + 1];
    if (migration) {
      try {
        migrated = migration(migrated);
        migrated.version = v + 1;
      } catch (error) {
        console.error(`迁移到版本 ${v + 1} 失败:`, error);
        throw new Error(`项目迁移失败：版本 ${v} → ${v + 1}`);
      }
    }
  }

  migrated.data = validateProjectData(migrated.data);

  return migrated as Project;
};

const readStorage = (): StorageData => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { projects: [] };
    }
    const data = JSON.parse(raw) as StorageData;
    const validProjects: Project[] = [];

    for (const project of data.projects) {
      try {
        const migrated = migrateProject(project);
        validProjects.push(migrated);
      } catch (error) {
        console.error('跳过无效项目:', error);
      }
    }

    if (validProjects.length !== data.projects.length) {
      writeStorage({ projects: validProjects });
    }

    return { projects: validProjects };
  } catch (error) {
    console.error('读取项目存储失败:', error);
    return { projects: [] };
  }
};

const writeStorage = (data: StorageData): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('写入项目存储失败:', error);
    if (error instanceof Error && error.name === 'QuotaExceededError') {
      alert('存储空间不足，请删除一些旧项目后重试。');
    }
    throw error;
  }
};

const generateId = (): string => {
  return `proj_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
};

const generateProjectName = (): string => {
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
  return `未命名项目 ${dateStr} ${timeStr}`;
};

export const projectStorage = {
  getAllProjects: (): Project[] => {
    const data = readStorage();
    return data.projects.sort((a, b) => b.updatedAt - a.updatedAt);
  },

  getProjectById: (id: string): Project | null => {
    const data = readStorage();
    return data.projects.find((p) => p.id === id) || null;
  },

  saveProject: (
    projectData: ProjectData,
    name?: string,
    existingId?: string
  ): Project => {
    const data = readStorage();
    const now = Date.now();
    const validatedData = validateProjectData(projectData);

    if (existingId) {
      const index = data.projects.findIndex((p) => p.id === existingId);
      if (index !== -1) {
        data.projects[index] = {
          ...data.projects[index],
          name: name || data.projects[index].name,
          data: validatedData,
          version: PROJECT_VERSION,
          updatedAt: now,
        };
        writeStorage(data);
        return data.projects[index];
      }
    }

    const newProject: Project = {
      id: generateId(),
      name: name || generateProjectName(),
      version: PROJECT_VERSION,
      data: validatedData,
      createdAt: now,
      updatedAt: now,
    };

    data.projects.push(newProject);
    writeStorage(data);
    return newProject;
  },

  updateProjectName: (id: string, name: string): Project | null => {
    const data = readStorage();
    const project = data.projects.find((p) => p.id === id);
    if (!project) return null;

    project.name = name;
    project.updatedAt = Date.now();
    writeStorage(data);
    return project;
  },

  updateProjectThumbnail: (id: string, thumbnail: string): Project | null => {
    const data = readStorage();
    const project = data.projects.find((p) => p.id === id);
    if (!project) return null;

    project.thumbnail = thumbnail;
    project.updatedAt = Date.now();
    writeStorage(data);
    return project;
  },

  deleteProject: (id: string): boolean => {
    const data = readStorage();
    const initialLength = data.projects.length;
    data.projects = data.projects.filter((p) => p.id !== id);
    if (data.projects.length === initialLength) return false;

    writeStorage(data);
    return true;
  },

  duplicateProject: (id: string, newName?: string): Project | null => {
    const data = readStorage();
    const project = data.projects.find((p) => p.id === id);
    if (!project) return null;

    const now = Date.now();
    const duplicate: Project = {
      id: generateId(),
      name: newName || `${project.name} (副本)`,
      version: PROJECT_VERSION,
      data: JSON.parse(JSON.stringify(project.data)),
      createdAt: now,
      updatedAt: now,
    };

    data.projects.push(duplicate);
    writeStorage(data);
    return duplicate;
  },

  getProjectCount: (): number => {
    return readStorage().projects.length;
  },

  exportProject: (project: Project): string => {
    return JSON.stringify(project, null, 2);
  },

  importProject: (jsonString: string): Project | null => {
    try {
      const parsed = JSON.parse(jsonString);
      if (!parsed.data || !parsed.version) {
        throw new Error('无效的项目文件格式');
      }

      const migrated = migrateProject(parsed);
      const data = readStorage();

      if (data.projects.some((p) => p.id === migrated.id)) {
        migrated.id = generateId();
        migrated.name = `${migrated.name} (导入)`;
      }

      data.projects.push(migrated);
      writeStorage(data);
      return migrated;
    } catch (error) {
      console.error('导入项目失败:', error);
      alert('导入失败：无效的项目文件格式。');
      return null;
    }
  },

  getCurrentVersion: (): number => {
    return PROJECT_VERSION;
  },

  validateAndMigrate: (project: any): Project => {
    return migrateProject(project);
  },
};
