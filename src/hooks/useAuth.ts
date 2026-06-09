import { useStore } from './useStore';

export const useAuth = () => {
  const currentUser = useStore((state) => state.currentUser);
  const users = useStore((state) => state.users);
  const setCurrentUser = useStore((state) => state.setCurrentUser);

  const isAdmin = currentUser.rol === 'Administrador';
  const isGerente = currentUser.rol === 'Gerente Comercial';
  const isAsesor = currentUser.rol === 'Asesor Inmobiliario';

  // Reglas de negocio RBAC a nivel de permisos de UI
  const canDelete = isAdmin;
  const canAccessConfig = isAdmin;
  const canAccessReports = isAdmin || isGerente;

  /**
   * Determina si el usuario activo tiene permisos para escribir/editar una entidad.
   * Si es Admin o Gerente Comercial, puede editar todo.
   * Si es Asesor Inmobiliario, solo puede editar si es el asesor responsable (ownerId).
   */
  const hasWritePermission = (ownerId?: string) => {
    if (isAdmin || isGerente) return true;
    if (isAsesor && ownerId && ownerId === currentUser.id) return true;
    return false;
  };

  return {
    user: currentUser,
    users,
    setCurrentUser,
    isAdmin,
    isGerente,
    isAsesor,
    canDelete,
    canAccessConfig,
    canAccessReports,
    hasWritePermission,
  };
};
