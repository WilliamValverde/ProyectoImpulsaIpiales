export interface LoginRequest {
    correo: string;
    password: string;
}

export interface UsuarioAutenticado {
    id: number;
    nombre: string;
    correo: string;
    rol: string;
    estado: string;
    mfaHabilitado?: boolean;
    fecha_registro?: string;
}

export interface LoginResponseData {
    token?: string;
    tokenTemporal?: string;
    requiereMfa: boolean;
    usuario: UsuarioAutenticado;
}

export interface LoginResponse {
    message: string;
    data: LoginResponseData;
}

export interface PerfilResponse {
    data: UsuarioAutenticado;
}

export interface LogoutResponse {
    message: string;
}

