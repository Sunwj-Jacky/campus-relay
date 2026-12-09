/**
 * 接口层 —— 统一封装 wx.request
 * ------------------------------------------------------------
 * 后端接入前：mock 数据在 mock.js 里，本层走本地逻辑。
 * 接入后端后：把 config.js 的 API_BASE 填上，本层自动切到网络请求。
 *
 * 鉴权：登录后由 session.js 提供 token，随请求头 Authorization 带上。
 * 后端未接入前该头为空，不影响本地逻辑。
 */
const { apiUrl, USE_MOCK } = require("./config");
const { getToken } = require("./session");
/** 发起一次请求 */
function request(options) {
    const method = options.method || "GET";
    const data = options.data;
    const auth = options.auth !== false;
    const header = { "content-type": "application/json" };
    if (auth) {
        const token = getToken();
        if (token)
            header.Authorization = `Bearer ${token}`;
    }
    return new Promise((resolve, reject) => {
        wx.request({
            url: apiUrl(options.path),
            method: method,
            data: data,
            header: header,
            timeout: 20000,
            success(res) {
                const status = res.statusCode;
                /* 官方要求：未授权请求应返回 401 / 403，而不是 200 带错误 */
                if (status === 401) {
                    reject({ code: 401, message: "登录已失效，请重新登录" });
                    return;
                }
                if (status === 403) {
                    reject({ code: 403, message: "没有权限执行该操作" });
                    return;
                }
                if (status < 200 || status >= 300) {
                    reject({
                        code: status,
                        message: (res.data && res.data.message) || `请求失败（${status}）`,
                    });
                    return;
                }
                resolve(res.data);
            },
            fail(err) {
                reject({
                    code: -1,
                    message: (err && err.errMsg) || "网络异常，请检查网络后重试",
                });
            },
        });
    });
}
function get(path, data, auth) {
    return request({ path: path, method: "GET", data: data, auth: auth });
}
function post(path, data, auth) {
    return request({ path: path, method: "POST", data: data, auth: auth });
}
function put(path, data, auth) {
    return request({ path: path, method: "PUT", data: data, auth: auth });
}
function del(path, data, auth) {
    return request({ path: path, method: "DELETE", data: data, auth: auth });
}
/**
 * 文件上传 —— 凭证照片等二进制数据统一走这里。
 * 上传成功后服务端返回 URL，本地只保存 URL，不保存图片本体。
 */
function upload(path, filePath, formData) {
    const fd = formData || {};
    return new Promise((resolve, reject) => {
        const token = getToken();
        wx.uploadFile({
            url: apiUrl(path),
            filePath: filePath,
            name: "file",
            formData: fd,
            header: token ? { Authorization: `Bearer ${token}` } : {},
            timeout: 60000,
            success(res) {
                let payload = {};
                try {
                    payload = typeof res.data === "string" ? JSON.parse(res.data) : res.data;
                }
                catch (e) {
                    payload = {};
                }
                if (res.statusCode < 200 || res.statusCode >= 300) {
                    reject({ code: res.statusCode, message: payload.message || "上传失败" });
                    return;
                }
                resolve(payload);
            },
            fail(err) {
                reject({ code: -1, message: (err && err.errMsg) || "上传失败，请重试" });
            },
        });
    });
}
module.exports = {
    request,
    get,
    post,
    put,
    del,
    upload,
    USE_MOCK,
};
