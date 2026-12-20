//schema >> validate proccess.env
// 1. errors >> missed fields
// 2. transform data in process.env
import {config} from "dotenv";
import {z}from 'zod';
config();

const schema= z.object({
    PORT:z.string().default('3000'),

    MONGODB_URL:z.string(),

    JWT_SECRET:z.string(),

    MAIL_HOST:z.string().default('smtp.gmail.com'),
    MAIL_PORT:z.string().default('587'),
    MAIL_USER:z.string().trim().toLowerCase(),
    MAIL_PASS:z.string(),
    MAIL_FROM_EMAIL:z.string().trim().toLowerCase().optional(),

    GOOGLE_WEB_AUTH_CLIENT_ID:z.string(),

    REDIS_PORT:z.string().default('6379'),
    REDIS_HOST:z.string(),
    REDIS_PASSWORD:z.string(),

    MAILJET_API_KEY:z.string(),
    MAILJET_API_SECRET:z.string(),
    MAILJET_FROM_EMAIL:z.string(),
    MAILJET_FROM_NAME:z.string(),

})

const parsed=schema.parse(process.env)


export const env ={
    port:Number(parsed.PORT),
    db:{
        url:parsed.MONGODB_URL,
    },
    google:{
        webClientId:parsed.GOOGLE_WEB_AUTH_CLIENT_ID,
    },
    redis:{
        host:parsed.REDIS_HOST,
        port:Number(parsed.REDIS_PORT),
        password:parsed.REDIS_PASSWORD,
    },
    nodemailer:{
        host:parsed.MAIL_HOST,
        port:Number(parsed.MAIL_PORT),
        user:parsed.MAIL_USER,
        pass:parsed.MAIL_PASS,
        fromEmail:parsed.MAIL_FROM_EMAIL || parsed.MAIL_USER,
    },
    jwt:{
        secret:parsed.JWT_SECRET,
    },
    mailjet:{
        apiKey:parsed.MAILJET_API_KEY,
        apiSecret:parsed.MAILJET_API_SECRET,
        fromEmail:parsed.MAILJET_FROM_EMAIL,
        fromName:parsed.MAILJET_FROM_NAME
    },
    payments:{},
    aws:{},

}