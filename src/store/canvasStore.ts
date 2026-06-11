import { create } from 'zustand';
import type { CanvasElement, Theme, ColorPalette, ThemeId, ProjectData } from '@/types';
import { themes } from '@/data/themes';
import { generateColorPalette } from '@/lib/colorUtils';

interface CanvasState {
  elements: CanvasElement[];
  selectedElementId: string | null;
  currentTheme: Theme;
  currentThemeId: ThemeId;
  colorPalette: ColorPalette;
  canvasBackground: string;
  canvasWidth: number;
  canvasHeight: number;
  nextZIndex: number;
  currentProjectId: string | null;

  addElement: (element: Omit<CanvasElement, 'id' | 'zIndex'>) => void;
  updateElement: (id: string, updates: Partial<CanvasElement>) => void;
  deleteElement: (id: string) => void;
  selectElement: (id: string | null) => void;
  moveElement: (id: string, x: number, y: number) => void;
  resizeElement: (id: string, width: number, height: number) => void;
  bringToFront: (id: string) => void;
  sendToBack: (id: string) => void;
  duplicateElement: (id: string) => void;
  clearCanvas: () => void;

  setTheme: (themeId: ThemeId) => void;
  setPrimaryColor: (color: string) => void;
  setCanvasBackground: (color: string) => void;
  setCanvasSize: (width: number, height: number) => void;

  serializeProjectData: () => ProjectData;
  loadProjectData: (data: ProjectData, projectId: string) => void;
  resetToDefault: () => void;
  setCurrentProjectId: (id: string | null) => void;
}

let elementIdCounter = 0;
const generateId = () => `elem_${Date.now()}_${elementIdCounter++}`;

const getDefaultState = () => ({
  elements: [],
  selectedElementId: null,
  currentTheme: themes.retro,
  currentThemeId: 'retro' as ThemeId,
  colorPalette: generateColorPalette(themes.retro.primaryColor),
  canvasBackground: themes.retro.backgroundColor,
  canvasWidth: 800,
  canvasHeight: 1000,
  nextZIndex: 1,
  currentProjectId: null,
});

export const useCanvasStore = create<CanvasState>((set, get) => ({
  ...getDefaultState(),

  addElement: (elementData) => {
    const state = get();
    const newElement: CanvasElement = {
      ...elementData,
      id: generateId(),
      zIndex: state.nextZIndex,
    };
    set({
      elements: [...state.elements, newElement],
      selectedElementId: newElement.id,
      nextZIndex: state.nextZIndex + 1,
    });
  },

  updateElement: (id, updates) => {
    set((state) => ({
      elements: state.elements.map((el) =>
        el.id === id ? { ...el, ...updates } : el
      ),
    }));
  },

  deleteElement: (id) => {
    set((state) => ({
      elements: state.elements.filter((el) => el.id !== id),
      selectedElementId: state.selectedElementId === id ? null : state.selectedElementId,
    }));
  },

  selectElement: (id) => {
    set({ selectedElementId: id });
  },

  moveElement: (id, x, y) => {
    set((state) => ({
      elements: state.elements.map((el) =>
        el.id === id ? { ...el, x, y } : el
      ),
    }));
  },

  resizeElement: (id, width, height) => {
    set((state) => ({
      elements: state.elements.map((el) =>
        el.id === id ? { ...el, width, height } : el
      ),
    }));
  },

  bringToFront: (id) => {
    const state = get();
    set({
      elements: state.elements.map((el) =>
        el.id === id ? { ...el, zIndex: state.nextZIndex } : el
      ),
      nextZIndex: state.nextZIndex + 1,
    });
  },

  sendToBack: (id) => {
    set((state) => {
      const minZ = Math.min(...state.elements.map((el) => el.zIndex));
      return {
        elements: state.elements.map((el) =>
          el.id === id ? { ...el, zIndex: minZ - 1 } : el
        ),
      };
    });
  },

  duplicateElement: (id) => {
    const state = get();
    const element = state.elements.find((el) => el.id === id);
    if (element) {
      const newElement: CanvasElement = {
        ...element,
        id: generateId(),
        x: element.x + 20,
        y: element.y + 20,
        zIndex: state.nextZIndex,
      };
      set({
        elements: [...state.elements, newElement],
        selectedElementId: newElement.id,
        nextZIndex: state.nextZIndex + 1,
      });
    }
  },

  clearCanvas: () => {
    set({ elements: [], selectedElementId: null, nextZIndex: 1 });
  },

  setTheme: (themeId) => {
    const theme = themes[themeId];
    set({
      currentTheme: theme,
      currentThemeId: themeId,
      colorPalette: generateColorPalette(theme.primaryColor),
      canvasBackground: theme.backgroundColor,
    });
  },

  setPrimaryColor: (color) => {
    set({
      colorPalette: generateColorPalette(color),
    });
  },

  setCanvasBackground: (color) => {
    set({ canvasBackground: color });
  },

  setCanvasSize: (width, height) => {
    set({ canvasWidth: width, canvasHeight: height });
  },

  serializeProjectData: () => {
    const state = get();
    return {
      elements: JSON.parse(JSON.stringify(state.elements)),
      selectedElementId: state.selectedElementId,
      currentThemeId: state.currentThemeId,
      colorPalette: { ...state.colorPalette },
      canvasBackground: state.canvasBackground,
      canvasWidth: state.canvasWidth,
      canvasHeight: state.canvasHeight,
      nextZIndex: state.nextZIndex,
    };
  },

  loadProjectData: (data: ProjectData, projectId: string) => {
    const theme = themes[data.currentThemeId] || themes.retro;
    set({
      elements: JSON.parse(JSON.stringify(data.elements)),
      selectedElementId: data.selectedElementId,
      currentTheme: theme,
      currentThemeId: data.currentThemeId,
      colorPalette: { ...data.colorPalette },
      canvasBackground: data.canvasBackground,
      canvasWidth: data.canvasWidth,
      canvasHeight: data.canvasHeight,
      nextZIndex: data.nextZIndex,
      currentProjectId: projectId,
    });
  },

  resetToDefault: () => {
    set(getDefaultState());
  },

  setCurrentProjectId: (id: string | null) => {
    set({ currentProjectId: id });
  },
}));
