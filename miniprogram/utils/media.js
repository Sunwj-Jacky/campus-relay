/**
 * 媒体 —— 选图、压缩、上传
 * ------------------------------------------------------------
 * 官方要点：
 *   · wx.chooseMedia 的 sizeType 控制压缩（platform-capabilities/miniapp/api/diffapi/chooseMedia.md）
 *   · 隐私接口必须先获授权（framework/user-privacy/miniprogram-intro.md）
 *   · wx.uploadFile 上传到服务端（api/network/upload/wx.md）
 *   · storage 上限 10MB（framework/ability/storage.md）→ 图片绝不能整张存本地
 *
 * 流程：wx.chooseMedia（compressed）→ wx.compressImage 再压 → wx.uploadFile
 *      → 本地只保存返回的 URL
 */
const { upload } = require("./api");
const { ensurePrivacyAuth } = require("./privacy-gate");
/** 压缩后的最大长边（像素） */
const MAX_EDGE = 1280;
/** 压缩质量 */
const QUALITY = 70;
/**
 * 选择图片（拍照或相册）。
 * @param count 最多选几张
 * @returns Promise<Array<{ path: string; size: number }>>
 */
function chooseMedia(count = 1) {
    return new Promise((resolve, reject) => {
        wx.chooseMedia({
            count: count,
            mediaType: ["image"],
            sourceType: ["album", "camera"],
            sizeType: ["compressed"],
            camera: "back",
            success(res) {
                const files = (res.tempFiles || []).map((f) => ({
                    path: f.tempFilePath,
                    size: f.size || 0,
                }));
                resolve(files);
            },
            fail(err) {
                const msg = (err && err.errMsg) || "";
                /* 用户主动取消不算错误 */
                if (msg.indexOf("cancel") !== -1) {
                    resolve([]);
                    return;
                }
                reject({ code: -1, message: msg || "选择图片失败" });
            },
        });
    });
}
/**
 * 压缩图片。长边超过 MAX_EDGE 时用 wx.compressImage 压到目标尺寸。
 * @returns Promise<string> 压缩后的本地临时路径
 */
function compress(path, quality = QUALITY) {
    return new Promise((resolve) => {
        /* 先拿到图片尺寸 */
        wx.getImageInfo({
            src: path,
            success(info) {
                const w = info.width || 0;
                const h = info.height || 0;
                const longEdge = Math.max(w, h);
                if (!longEdge || longEdge <= MAX_EDGE) {
                    /* 尺寸已合规，直接压缩质量即可 */
                    doCompress(path, quality, resolve);
                    return;
                }
                /* 用 canvas 缩放到目标尺寸 */
                const scale = MAX_EDGE / longEdge;
                const tw = Math.round(w * scale);
                const th = Math.round(h * scale);
                wx.compressImage({
                    src: path,
                    quality: quality,
                    compressedWidth: tw,
                    compressedHeight: th,
                    success(res) {
                        resolve(res.tempFilePath);
                    },
                    fail() {
                        /* 压缩失败就用原图 */
                        resolve(path);
                    },
                });
            },
            fail() {
                resolve(path);
            },
        });
    });
}
/** 兼容旧基础库：只有 quality 参数 */
function doCompress(path, quality, resolve) {
    wx.compressImage({
        src: path,
        quality: quality,
        success(res) {
            resolve(res.tempFilePath);
        },
        fail() {
            resolve(path);
        },
    });
}
/**
 * 完整流程：选图 → 压缩 → 上传 → 返回 URL。
 * 后端未接入时返回本地临时路径（仅开发期预览用）。
 *
 * @param field 后端表单字段名
 */
function pickAndUpload(field = "file", count = 1) {
    return new Promise((resolve, reject) => {
        ensurePrivacyAuth(() => {
            chooseMedia(count)
                .then(async (files) => {
                if (!files.length) {
                    resolve([]);
                    return;
                }
                const out = [];
                for (let i = 0; i < files.length; i++) {
                    const f = files[i];
                    /* eslint-disable no-await-in-loop */
                    const small = await compress(f.path);
                    try {
                        const res = await upload("/api/upload", small, { kind: field });
                        out.push({ url: res.url, name: res.name, local: small });
                    }
                    catch (err) {
                        /* 后端未接入时退回本地路径 */
                        out.push({ url: small, name: "凭证照片", local: small });
                    }
                }
                resolve(out);
            })
                .catch(reject);
        });
    });
}
module.exports = {
    chooseMedia,
    compress,
    pickAndUpload,
};
