import { JwtPayload } from "jsonwebtoken";

export interface TUserPayload extends JwtPayload {
    id: string;
    email: string;
    userName: string;
    jti?: string;
}
