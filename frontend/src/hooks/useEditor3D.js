import { useEditor3D } from '../context/EditorContext';

export function useEditor() {
  return useEditor3D();
}

export { useEditor3D };
