import { TUserPayload } from "./userPayload.interface";

declare global {
    namespace Express {
        interface Request {
            user?: TUserPayload;
        }
    }
}
