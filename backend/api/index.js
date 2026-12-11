"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const envalid_1 = require("envalid");
const server_1 = __importDefault(require("../src/app/server"));
(0, envalid_1.cleanEnv)(process.env, {
    APPSETTING_NEWS_API_KEY: (0, envalid_1.str)({ default: '' }),
    APPSETTING_PORT: (0, envalid_1.port)({ default: 3000 }),
    APPSETTING_ENABLE_CORS: (0, envalid_1.str)({ default: 'false' }),
    APPSETTING_DEBUG: (0, envalid_1.str)({ default: 'false' }),
    APPSETTING_CORS_ORIGINS: (0, envalid_1.str)({ default: '' }),
    APPSETTING_TRUST_PROXY: (0, envalid_1.str)({ default: '' }),
    APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS: (0, envalid_1.num)({ default: 30000 }),
});
const server = new server_1.default();
exports.default = server.app;
