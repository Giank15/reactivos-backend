/** Payload firmado del access token. */
export interface JwtPayload {
    sub: string;
    email: string;
    role: string;
    iat?: number;
    exp?: number;
}

/** Payload firmado del refresh token. */
export interface RefreshTokenPayload {
    sub: string;
    jti: string;
    iat?: number;
    exp?: number;
}

/**
 * Forma normalizada que el JwtStrategy deja en `req.user`.
 * Nota: `id` (no `sub`) — el strategy hace el mapeo `sub → id`.
 * Este es el tipo que consume `@CurrentUser()` y los servicios.
 */
export interface Permission {
    resource: string;
    actions: string[];
}

export interface RoleDetail {
    _id: string;
    name: string;
    description?: string;
    permissions: Permission[];
    isSystem?: boolean;
}

export interface AuthUser {
    id: string;
    email: string;
    role: string;
}

export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}

/** Vista pública de usuario para respuestas (`/auth/me`, etc.). */
export interface AuthUserView {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    roleDetail: RoleDetail;
    requiresPasswordChange: boolean;
}

export interface AuthResponse extends AuthTokens {
    user: AuthUserView;
}