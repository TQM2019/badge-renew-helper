/* Adapted from 一键续牌助手.user.js v2.2.0 by HuyaEx Helper. */
(function(job){
'use strict';
const IS_DOUYU=job.site==='dy', room=job.room, unsafeWindow=window, cfg={dyPropId:0};
if(location.origin!=='https://www.'+(IS_DOUYU?'douyu':'huya')+'.com'||!(/^[1-9]\d{0,14}$/.test(room))) return false;
const post=(kind,text)=>window.chrome.webview.postMessage(JSON.stringify({id:job.id,kind,text:String(text)}));
const log=t=>post('log',t);
const fail=e=>post('error',e.message||String(e));
async function gmRequest(p){
    const r=await fetch(p.url,{method:p.method,headers:p.headers,body:p.data,credentials:'same-origin',signal:AbortSignal.timeout(20000)});
    if(!r.ok)throw Error('请求失败 HTTP '+r.status);
    return {responseText:await r.text(),status:r.status};
}
function GM_xmlhttpRequest(p){
    fetch(p.url,{method:p.method,body:p.data,credentials:'same-origin',signal:AbortSignal.timeout(p.timeout)})
    .then(async r=>{if(!r.ok)throw Error();return {response:await r.arrayBuffer()}})
    .then(p.onload,e=>e.name==='TimeoutError'?p.ontimeout():p.onerror());
}
    // 虎牙配置仅由本机环境传入，不随源码分发。
    const APPKEY = job.sequenceKey;
    const CONSUME_GIFT_APPKEY = job.giftKey;
    const HULIANG_GIFT_ID = 4; // 虎粮礼物 id
    const DOUYU_RENEW_PROPS = [268, 2358]; // 斗鱼续牌用的荧光棒 propId（与 DouyuEx 一致）

    /* ============================== 工具函数 ============================== */
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    function getCookie(name) {
        const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
        return m ? decodeURIComponent(m[1]) : '';
    }
    function myUid() {
        return Number(getCookie('udb_uid') || getCookie('yyuid') || 0);
    }

    // ---- MD5 (RFC 1321) ----
    function md5(str) {
        const utf8 = unescape(encodeURIComponent(str));
        const n = utf8.length;
        const words = [];
        for (let i = 0; i < n; i++) words[i >> 2] = (words[i >> 2] || 0) | (utf8.charCodeAt(i) << ((i % 4) * 8));
        words[n >> 2] = (words[n >> 2] || 0) | (0x80 << ((n % 4) * 8));
        const lenIdx = (((n + 8) >> 6) << 4) + 14;
        words[lenIdx] = n * 8;
        words[lenIdx + 1] = Math.floor((n * 8) / 4294967296);

        const safeAdd = (x, y) => {
            const l = (x & 0xffff) + (y & 0xffff);
            return (((x >> 16) + (y >> 16) + (l >> 16)) << 16) | (l & 0xffff);
        };
        const rotl = (v, c) => (v << c) | (v >>> (32 - c));
        const cmn = (q, a, b, x, s, t) => safeAdd(rotl(safeAdd(safeAdd(a, q), safeAdd(x, t)), s), b);
        const ff = (a, b, c, d, x, s, t) => cmn((b & c) | (~b & d), a, b, x, s, t);
        const gg = (a, b, c, d, x, s, t) => cmn((b & d) | (c & ~d), a, b, x, s, t);
        const hh = (a, b, c, d, x, s, t) => cmn(b ^ c ^ d, a, b, x, s, t);
        const ii = (a, b, c, d, x, s, t) => cmn(c ^ (b | ~d), a, b, x, s, t);

        let a = 1732584193, b = -271733879, c = -1732584194, d = 271733878;
        for (let i = 0; i < words.length; i += 16) {
            const oa = a, ob = b, oc = c, od = d;
            const x = (j) => words[i + j] | 0;
            a = ff(a, b, c, d, x(0), 7, -680876936);   d = ff(d, a, b, c, x(1), 12, -389564586);
            c = ff(c, d, a, b, x(2), 17, 606105819);   b = ff(b, c, d, a, x(3), 22, -1044525330);
            a = ff(a, b, c, d, x(4), 7, -176418897);   d = ff(d, a, b, c, x(5), 12, 1200080426);
            c = ff(c, d, a, b, x(6), 17, -1473231341); b = ff(b, c, d, a, x(7), 22, -45705983);
            a = ff(a, b, c, d, x(8), 7, 1770035416);   d = ff(d, a, b, c, x(9), 12, -1958414417);
            c = ff(c, d, a, b, x(10), 17, -42063);     b = ff(b, c, d, a, x(11), 22, -1990404162);
            a = ff(a, b, c, d, x(12), 7, 1804603682);  d = ff(d, a, b, c, x(13), 12, -40341101);
            c = ff(c, d, a, b, x(14), 17, -1502002290); b = ff(b, c, d, a, x(15), 22, 1236535329);

            a = gg(a, b, c, d, x(1), 5, -165796510);   d = gg(d, a, b, c, x(6), 9, -1069501632);
            c = gg(c, d, a, b, x(11), 14, 643717713);  b = gg(b, c, d, a, x(0), 20, -373897302);
            a = gg(a, b, c, d, x(5), 5, -701558691);   d = gg(d, a, b, c, x(10), 9, 38016083);
            c = gg(c, d, a, b, x(15), 14, -660478335); b = gg(b, c, d, a, x(4), 20, -405537848);
            a = gg(a, b, c, d, x(9), 5, 568446438);    d = gg(d, a, b, c, x(14), 9, -1019803690);
            c = gg(c, d, a, b, x(3), 14, -187363961);  b = gg(b, c, d, a, x(8), 20, 1163531501);
            a = gg(a, b, c, d, x(13), 5, -1444681467); d = gg(d, a, b, c, x(2), 9, -51403784);
            c = gg(c, d, a, b, x(7), 14, 1735328473);  b = gg(b, c, d, a, x(12), 20, -1926607734);

            a = hh(a, b, c, d, x(5), 4, -378558);      d = hh(d, a, b, c, x(8), 11, -2022574463);
            c = hh(c, d, a, b, x(11), 16, 1839030562); b = hh(b, c, d, a, x(14), 23, -35309556);
            a = hh(a, b, c, d, x(1), 4, -1530992060);  d = hh(d, a, b, c, x(4), 11, 1272893353);
            c = hh(c, d, a, b, x(7), 16, -155497632);  b = hh(b, c, d, a, x(10), 23, -1094730640);
            a = hh(a, b, c, d, x(13), 4, 681279174);   d = hh(d, a, b, c, x(0), 11, -358537222);
            c = hh(c, d, a, b, x(3), 16, -722521979);  b = hh(b, c, d, a, x(6), 23, 76029189);
            a = hh(a, b, c, d, x(9), 4, -640364487);   d = hh(d, a, b, c, x(12), 11, -421815835);
            c = hh(c, d, a, b, x(15), 16, 530742520);  b = hh(b, c, d, a, x(2), 23, -995338651);

            a = ii(a, b, c, d, x(0), 6, -198630844);   d = ii(d, a, b, c, x(7), 10, 1126891415);
            c = ii(c, d, a, b, x(14), 15, -1416354905); b = ii(b, c, d, a, x(5), 21, -57434055);
            a = ii(a, b, c, d, x(12), 6, 1700485571);  d = ii(d, a, b, c, x(3), 10, -1894986606);
            c = ii(c, d, a, b, x(10), 15, -1051523);   b = ii(b, c, d, a, x(1), 21, -2054922799);
            a = ii(a, b, c, d, x(8), 6, 1873313359);   d = ii(d, a, b, c, x(15), 10, -30611744);
            c = ii(c, d, a, b, x(6), 15, -1560198380); b = ii(b, c, d, a, x(13), 21, 1309151649);
            a = ii(a, b, c, d, x(4), 6, -145523070);   d = ii(d, a, b, c, x(11), 10, -1120210379);
            c = ii(c, d, a, b, x(2), 15, 718787259);   b = ii(b, c, d, a, x(9), 21, -343485551);

            a = safeAdd(a, oa); b = safeAdd(b, ob); c = safeAdd(c, oc); d = safeAdd(d, od);
        }
        const hex = (v) => {
            let s = '';
            for (let i = 0; i < 4; i++) s += ('0' + ((v >> (i * 8)) & 0xff).toString(16)).slice(-2);
            return s;
        };
        return hex(a) + hex(b) + hex(c) + hex(d);
    }

    /* ============================== Taf/Jce 请求结构体 ============================== */
    // 说明：字段 tag 来自虎牙 web 官方 JS 里的 readFrom/writeTo 定义
const Taf = (function(module,exports,define){ /* INSERT_WUP */ return module.exports; })({}, {}, undefined);

    function userIdStruct() {
        const uid = myUid();
        return {
            lUid: uid, sGuid: '', sToken: '', sHuYaUA: 'webh5&1.0.0&huya',
            sCookie: document.cookie, iTokenType: 0, sDeviceInfo: '',
            writeTo(os) {
                os.writeInt64(0, this.lUid);
                os.writeString(1, this.sGuid);
                os.writeString(2, this.sToken);
                os.writeString(3, this.sHuYaUA);
                os.writeString(4, this.sCookie);
                os.writeInt32(5, this.iTokenType);
                os.writeString(6, this.sDeviceInfo);
            },
        };
    }

    function reqBadgeInfoList() {
        const u = userIdStruct();
        return { writeTo(os) { os.writeStruct(0, u); os.writeInt64(1, 0); os.writeInt32(2, 0); os.writeInt64(3, 0); os.writeInt32(4, 0); } };
    }
    function reqFansSign() {
        const u = userIdStruct();
        return { lPid: 0, writeTo(os) { os.writeStruct(0, u); os.writeInt64(1, this.lPid); } };
    }
    function reqGetSequence() {
        const u = userIdStruct();
        const iSeqNum = 1, iFromType = 5, iBusinessType = 1;
        const sign = md5(String(getCookie('udb_uid') || 0) + iSeqNum + iFromType + iBusinessType + APPKEY);
        return {
            writeTo(os) {
                os.writeStruct(0, u);
                os.writeInt32(1, iSeqNum);
                os.writeInt32(2, iFromType);
                os.writeInt32(3, iBusinessType);
                os.writeString(4, sign);
            },
        };
    }
    function reqConsumeGift(p) {
        // p: {giftType, giftCount, presenterUid, payId}
        const u = userIdStruct();
        return {
            writeTo(os) {
                os.writeStruct(0, u);
                os.writeInt64(1, 0);                 // lSid
                os.writeInt64(2, 0);                 // lSubSid
                os.writeInt32(3, 0);                 // iShowFreeitemInfo
                os.writeInt32(4, p.giftType);        // iItemType
                os.writeInt32(5, p.giftCount);       // iItemCount
                os.writeInt64(6, p.presenterUid);    // lPresenterUid
                os.writeString(7, p.payId);          // sPayId
                os.writeString(8, '');               // sSendContent
                os.writeInt32(9, 2);                 // iPayPloy
                os.writeInt32(10, 5);                // iFromType
                os.writeString(11, '');              // sExpand
                os.writeInt32(12, 5);                // iTemplateType
                os.writeString(13, getCookie('username')); // sPassport
                os.writeInt16(14, 0);                // iEventType
                os.writeInt32(19, 0);                // iUseType
            },
        };
    }
    function reqConsumeGiftSafe(p) {
        const u = userIdStruct();
        const passport = getCookie('username');
        const sign = md5(String(u.lUid) + String(0) + 0 + p.giftType + p.giftCount + p.presenterUid +
            p.payId + 2 + 5 + 5 + passport + 2 + CONSUME_GIFT_APPKEY);
        return {
            writeTo(os) {
                os.writeStruct(0, u);
                os.writeInt64(1, 0);                 // lRoomId
                os.writeInt32(2, 0);                 // iShowFreeitemInfo
                os.writeInt32(3, p.giftType);
                os.writeInt32(4, p.giftCount);
                os.writeInt64(5, p.presenterUid);    // lPresenterUid
                os.writeInt64(6, p.presenterUid);    // lHomeOwnerUid
                os.writeString(7, p.payId);
                os.writeString(8, '');
                os.writeInt32(9, 2);                 // iPayPloy
                os.writeInt32(10, 5);                // iFromType
                os.writeString(11, '');
                os.writeInt32(12, 5);                // iTemplateType
                os.writeString(13, passport);
                os.writeInt16(14, 2);                // iEventType
                os.writeString(15, sign);            // sSign
                os.writeInt32(16, 0);                // iUseType
            },
        };
    }
    function reqGetPackageGift() {
        const u = userIdStruct();
        return { writeTo(os) { os.writeStruct(0, u); os.writeInt64(1, 0); } };
    }

    /* ============================== Taf/Jce 响应结构体 ============================== */
    function makeCls(fields) {
        // fields: [[name, type, tag, default]]  type: int32/int64/string/struct
        const Cls = function () {
            fields.forEach(([n, t, , d]) => { this[n] = t === 'struct' ? new d() : (t === 'vector' ? null : d); });
        };
        Cls.prototype.readFrom = function (is) {
            for (const [n, t, tag, d] of fields) {
                if (t === 'int32') this[n] = is.readInt32(tag, false, this[n]);
                else if (t === 'int64') this[n] = is.readInt64(tag, false, this[n]);
                else if (t === 'string') this[n] = is.readString(tag, false, this[n]);
                else if (t === 'struct') this[n] = is.readStruct(tag, false, this[n]);
            }
        };
        Cls.prototype._clone = function () { return new Cls(); };
        Cls.prototype._read = function (is, tag, obj) { return is.readStruct(tag, true, obj); };
        Cls.prototype._write = function (os, tag, obj) { os.writeStruct(tag, obj); };
        return Cls;
    }

    const FansSignInfoCls = makeCls([
        ['iPos', 'int32', 0, 0], ['lPosTime', 'int64', 1, 0], ['lSignInFlag', 'int64', 2, 0],
    ]);
    const GetFansSignRspCls = makeCls([
        ['iCode', 'int32', 0, 0], ['sMsg', 'string', 1, ''], ['tSign', 'struct', 2, FansSignInfoCls],
    ]);
    const FansSignRspCls = makeCls([['iCode', 'int32', 0, 0], ['sMsg', 'string', 1, '']]);
    const BadgeInfoCls = makeCls([
        ['lUid', 'int64', 0, 0], ['lBadgeId', 'int64', 1, 0], ['sPresenterNickName', 'string', 2, ''],
        ['sBadgeName', 'string', 3, ''], ['iBadgeLevel', 'int32', 4, 0], ['iRank', 'int32', 5, 0],
        ['iScore', 'int32', 6, 0], ['iNextScore', 'int32', 7, 0],
    ]);
    const BadgeInfoListRspCls = makeCls([
        ['vBadgeInfo', 'vector', 0, BadgeInfoCls], ['lUsingBadgeId', 'int64', 1, 0], ['lUid', 'int64', 2, 0],
    ]);
    const GetSequenceRspCls = makeCls([['iRetCode', 'int32', 0, 0], ['sSeq', 'string', 1, '']]);
    const ConsumeGiftRspCls = makeCls([
        ['iPayRespCode', 'int32', 0, -1], ['strPayConfirmUrl', 'string', 4, ''], ['sMsg', 'string', 11, ''],
    ]);
    const PackageGiftSimpleInfoCls = makeCls([
        ['iItemType', 'int32', 0, 0], ['iValue', 'int32', 1, 0], ['sItemImage', 'string', 2, ''],
        ['sItemName', 'string', 3, ''],
    ]);
    const LeftShowInfoCls = makeCls([['lMinSecond', 'int64', 0, 0], ['lItemCount', 'int64', 1, 0]]);
    const PackageGiftDetailCls = makeCls([
        ['tSimepleInfo', 'struct', 0, PackageGiftSimpleInfoCls], ['lExpireCountInDay', 'int64', 2, 0],
        ['lMostEarlyExpireTime', 'int64', 3, 0], ['vList', 'vector', 4, LeftShowInfoCls], ['lTotalCount', 'int64', 5, 0],
    ]);
    const GetPackageGiftRspCls = makeCls([
        ['vDetail', 'vector', 0, PackageGiftDetailCls], ['lServiceTime', 'int64', 1, 0],
    ]);

    // 给 makeCls 补 vector 支持（需在 Taf 存在时构建）
    // readFrom 里 vector 分支：
    (function patchVector() {
        // 重新定义带 vector 字段的响应结构体 readFrom
        function readVec(is, tag, ItemCls) {
            const v = new Taf.Vector(new ItemCls());
            return is.readVector(tag, false, v);
        }
        BadgeInfoListRspCls.prototype.readFrom = function (is) {
            this.vBadgeInfo = readVec(is, 0, BadgeInfoCls);
            this.lUsingBadgeId = is.readInt64(1, false, this.lUsingBadgeId);
            this.lUid = is.readInt64(2, false, this.lUid);
        };
        PackageGiftDetailCls.prototype.readFrom = function (is) {
            this.tSimepleInfo = is.readStruct(0, false, this.tSimepleInfo);
            this.lExpireCountInDay = is.readInt64(2, false, this.lExpireCountInDay);
            this.lMostEarlyExpireTime = is.readInt64(3, false, this.lMostEarlyExpireTime);
            this.vList = readVec(is, 4, LeftShowInfoCls);
            this.lTotalCount = is.readInt64(5, false, this.lTotalCount);
        };
        GetPackageGiftRspCls.prototype.readFrom = function (is) {
            this.vDetail = readVec(is, 0, PackageGiftDetailCls);
            this.lServiceTime = is.readInt64(1, false, this.lServiceTime);
        };
    })();

    /* ============================== Wup 通道 ============================== */
    // 通道 A：复用页面自带信令（TTP），优先
    // 通道 B：自带 Wup-over-HTTP（cdnws.api.huya.com），兜底，页面无 TTP 时也可用
    let wupSeq = 100000;

    function makeBaseinfo() {
        const uid = myUid();
        const os = new Taf.JceOutputStream();
        os.writeInt64(0, uid);                       // lUid
        os.writeString(1, '');                       // sGuid
        os.writeString(2, 'webh5&1.0.0&huya');       // sUA
        os.writeString(3, '');                       // sAppSrc
        os.writeString(4, '');                       // sMid
        os.writeString(5, '');                       // sExp
        os.writeInt32(6, 0);                         // iTokenType
        os.writeString(7, '');                       // sToken
        os.writeString(8, uid > 0 ? document.cookie : ''); // sCookie
        os.writeString(9, '');                       // sTraceId
        const buf = os.getBuffer();
        const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
        let s = '';
        for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
        return '?baseinfo=' + encodeURIComponent(btoa(s));
    }

    function wupHttpCall(servant, func, buildReq, RspCls, timeout = 15000) {
        return new Promise((resolve, reject) => {
            const w = new Taf.Wup();
            w.setServant(servant);
            w.setFunc(func);
            w.setRequestId(++wupSeq);
            w.writeStruct('tReq', buildReq());
            const body = w.encode().getBuffer();
            const u8 = body instanceof Uint8Array ? body : new Uint8Array(body);
            GM_xmlhttpRequest({
                method: 'POST',
                url: 'https://cdnws.api.huya.com' + makeBaseinfo() + '&' + 'timestamp=' + Date.now(),
                data: u8,
                responseType: 'arraybuffer',
                timeout,
                onload(res) {
                    try {
                        const rw = new Taf.Wup();
                        rw.decode(res.response);
                        let bcode = 0;
                        try { bcode = rw.readInt32(''); } catch (e) { /* 部分响应无返回码 */ }
                        const rsp = rw.readStruct('tRsp', new RspCls(), RspCls);
                        rsp._bcode = bcode;
                        resolve(rsp);
                    } catch (e) {
                        reject(new Error('Wup 解码失败: ' + e.message));
                    }
                },
                onerror: () => reject(new Error('网络错误(' + func + ')')),
                ontimeout: () => reject(new Error('超时(' + func + ')')),
            });
        });
    }

    function wupPageCall(servant, func, buildReq, timeout = 10000) {
        return new Promise((resolve, reject) => {
            let done = false, sent=false;
            const finish = (fn, v) => { if (!done) { done = true; clearTimeout(timer); if(fn===reject && sent && func.startsWith('consumeGift')) v.sent=true; fn(v); } };
            const timer = setTimeout(() => finish(reject, new Error(func + ' 超时')), timeout);
            try {
                const TTP = unsafeWindow.TTP || window.TTP;
                if (!TTP || typeof TTP.ready !== 'function') return finish(reject, new Error('页面 TTP 不可用'));
                TTP.ready((t) => {
                    try {
                        if (!t || typeof t.sendWup2 !== 'function') return finish(reject, new Error('sendWup2 不可用'));
                        const req = buildReq(t);
                        if (done) return; sent=true; t.sendWup2(servant, func, req, (rsp) => {
                            if (!rsp) return finish(reject, new Error('无响应'));
                            if (rsp.response) rsp = rsp.response;
                            finish(resolve, rsp);
                        });
                    } catch (e) { finish(reject, e); }
                });
            } catch (e) { finish(reject, e); }
        });
    }

    // 统一入口：优先页面通道，失败自动切 HTTP 通道
    async function wupCall(servant, func, buildReqHttp, buildReqPage, RspCls, validate) {
        if (buildReqPage) {
            try {
                const rsp = await wupPageCall(servant, func, buildReqPage);
                if (!validate || validate(rsp)) return { rsp, channel: 'page' }; if(func.startsWith('consumeGift')) throw Object.assign(new Error('送礼结果未知'),{sent:true});
            } catch (e) { if (e.sent) throw e; }
        }
        const rsp = await wupHttpCall(servant, func, buildReqHttp, RspCls);
        if (validate && !validate(rsp)) throw new Error(func + ' 返回异常');
        return { rsp, channel: 'http' };
    }

    /* ============================== 业务 API ============================== */

    // 页面 TTP 通道的请求构建（用页面自带结构体，字段同上）
    function pageReq(name, fill) {
        return (t) => {
            const Cls = t && t.taf && t.taf.HUYA && t.taf.HUYA[name];
            if (!Cls) throw new Error('结构体缺失 ' + name);
            const req = new Cls();
            if (t.userId !== undefined && 'tUserId' in req) req.tUserId = t.userId;
            if (t.userId !== undefined && 'tId' in req) req.tId = t.userId;
            fill(req, t);
            return req;
        };
    }

    // 1) 我的粉丝牌列表
    async function getBadgeList() {
        const { rsp } = await wupCall(
            'liveui', 'queryBadgeInfoList',
            reqBadgeInfoList,
            (t) => {
                const Cls = t && t.taf && t.taf.HUYA && t.taf.HUYA.BadgeInfoListReq;
                if (!Cls) throw new Error('no cls');
                const req = new Cls();
                req.tUserId = t.userId;
                return req;
            },
            BadgeInfoListRspCls,
            (r) => r && r.vBadgeInfo
        );
        const v = rsp.vBadgeInfo;
        const arr = v && Array.isArray(v.value) ? v.value : (Array.isArray(v) ? v : []);
        return arr
            .map((b) => ({
                pid: Number(b.lBadgeId),                 // 主播 uid
                nick: b.sPresenterNickName || '',
                name: b.sBadgeName || '',
                level: Number(b.iBadgeLevel) || 0,
                score: Number(b.iScore) || 0,
                nextScore: Number(b.iNextScore) || 0,
            }))
            .filter((b) => b.pid > 0);
    }

    // 2) 粉丝团打卡
    async function checkIn(pid) {
        const { rsp } = await wupCall(
            'wupui', 'getFansSign',
            () => { const r = reqFansSign(); r.lPid = pid; return r; },
            pageReq('GetFansSignReq', (req) => { req.lPid = pid; }),
            GetFansSignRspCls,
            (r) => r && r.tSign
        );
        const sign = rsp.tSign;
        if (!sign) throw new Error('拿不到打卡状态');
        if ((1 << (Number(sign.iPos) - 1)) & Number(sign.lSignInFlag)) return 'done';
        const { rsp: r2 } = await wupCall(
            'wupui', 'setFansSign',
            () => { const r = reqFansSign(); r.lPid = pid; return r; },
            pageReq('FansSignReq', (req) => { req.lPid = pid; }),
            FansSignRspCls,
            (r) => r
        );
        if (typeof r2.iCode === 'number' && r2.iCode !== 0) throw new Error(r2.sMsg || ('iCode ' + r2.iCode));
        return 'ok';
    }

    // 3) 取支付序列号
    async function getPayId() {
        const { rsp } = await wupCall(
            'sequenceui', 'getSequence',
            reqGetSequence,
            pageReq('GetSequenceReq', (req) => {
                req.iSeqNum = 1; req.iFromType = 5; req.iBusinessType = 1;
                req.sSgin = md5(String(getCookie('udb_uid') || 0) + 1 + 5 + 1 + APPKEY);
            }),
            GetSequenceRspCls,
            (r) => r && typeof r.sSeq === 'string' && r.sSeq.length > 0
        );
        return rsp.sSeq;
    }

    // 4) 送礼（失败自动尝试 consumeGiftSafe）
    async function sendGift(presenterUid, giftType, giftCount) {
        const payId = await getPayId();
        const param = { giftType, giftCount, presenterUid, payId };
        let rsp;
        try {
            ({ rsp } = await wupCall(
                'PropsUIServer', 'consumeGift',
                () => reqConsumeGift(param),
                pageReq('ConsumeGiftReq', (req) => {
                    req.iShowFreeitemInfo = 0; req.iItemType = giftType; req.iItemCount = giftCount;
                    req.lPresenterUid = presenterUid; req.sPayId = payId; req.sSendContent = '';
                    req.iPayPloy = 2; req.iFromType = 5; req.sExpand = ''; req.iTemplateType = 5;
                    req.sPassport = getCookie('username'); req.iEventType = 0; req.iUseType = 0;
                }),
                ConsumeGiftRspCls,
                (r) => r && typeof r.iPayRespCode === 'number'
            ));
            if (rsp.iPayRespCode === 0) return { ok: true, msg: rsp.sMsg || '', payId };
        } catch (e) {
            throw e;
        }
        ({ rsp } = await wupCall(
            'PropsUIServer', 'consumeGiftSafe',
            () => reqConsumeGiftSafe(param),
            pageReq('ConsumeGiftSafeReq', (req) => {
                const passport = getCookie('username');
                req.lRoomId = 0; req.iShowFreeitemInfo = 0; req.iItemType = giftType; req.iItemCount = giftCount;
                req.lPresenterUid = presenterUid; req.lHomeOwnerUid = presenterUid; req.sPayId = payId;
                req.sSendContent = ''; req.iPayPloy = 2; req.iFromType = 5; req.sExpand = '';
                req.iTemplateType = 5; req.sPassport = passport; req.iEventType = 2;
                req.sSign = md5(String(myUid()) + String(0) + 0 + giftType + giftCount + presenterUid +
                    payId + 2 + 5 + 5 + passport + 2 + CONSUME_GIFT_APPKEY);
                req.iUseType = 0;
            }),
            ConsumeGiftRspCls,
            (r) => r && typeof r.iPayRespCode === 'number'
        ));
        if (rsp.iPayRespCode === 0) return { ok: true, msg: rsp.sMsg || '', payId, safe: true };
        return { ok: false, msg: rsp.sMsg || ('iPayRespCode=' + rsp.iPayRespCode) };
    }

    // 5) 背包列表
    async function getBackpack() {
        const { rsp } = await wupCall(
            'wupui', 'getPackageGift',
            reqGetPackageGift,
            pageReq('GetPackageGiftReq', () => {}),
            GetPackageGiftRspCls,
            (r) => r && r.vDetail
        );
        const v = rsp.vDetail;
        const arr = v && Array.isArray(v.value) ? v.value : (Array.isArray(v) ? v : []);
        return arr.map((d) => ({
            giftType: Number(d.tSimepleInfo && d.tSimepleInfo.iItemType) || 0,
            name: (d.tSimepleInfo && d.tSimepleInfo.sItemName) || ('礼物' + (d.tSimepleInfo && d.tSimepleInfo.iItemType)),
            count: Number(d.lTotalCount) || 0,
            expireCountInDay: Number(d.lExpireCountInDay) || 0,
            earliestExpire: Number(d.lMostEarlyExpireTime) || 0,
        })).filter((d) => d.giftType > 0 && d.count > 0);
    }

    // 粉丝牌列表（解析 getFansBadgeList 页面，与 DouyuEx 同源）
    async function dyGetBadgeRooms() {
        const res = await gmRequest({ method: 'GET', url: 'https://www.douyu.com/member/cp/getFansBadgeList' });
        const doc = new DOMParser().parseFromString(res.responseText || '', 'text/html');
        const wrap = doc.getElementsByClassName('fans-badge-list')[0];
        if (!wrap || !wrap.lastElementChild) throw new Error('拿不到粉丝牌列表（请确认已登录斗鱼）');
        const tb = wrap.lastElementChild;
        return Array.from(tb.children)
            .filter((r) => r.getAttribute && r.getAttribute('data-fans-room'))
            .map((r) => {
                const cells = r.cells || r.children;
                const t0 = ((cells && cells[0] && cells[0].textContent) || r.textContent || '').replace(/\s+/g, ' ').trim();
                const t1 = ((cells && cells[1] && cells[1].textContent) || '').replace(/\s+/g, ' ').trim();
                return {
                    pid: Number(r.getAttribute('data-fans-room')), // 斗鱼这里就是房间号，可直接送礼
                    nick: t0.slice(0, 24),
                    name: t1.slice(0, 24),
                    level: 0,
                    expireTs: Number(r.getAttribute('data-fans-gbdgts') || 0) * 1000,
                };
            })
            .filter((b) => b.pid > 0);
    }

    // 背包（字段容错 + 异常时输出原始响应方便排查）
    async function dyGetBackpack(rid) {
        const res = await gmRequest({ method: 'GET', url: 'https://www.douyu.com/japi/prop/backpack/web/v5?rid=' + rid });
        let j = null;
        try { j = JSON.parse(res.responseText || '{}'); } catch (e) { /* 下面处理 */ }
        if (!j || typeof j !== 'object') {

            throw new Error('背包数据解析失败（HTTP ' + res.status + '，可能未登录斗鱼）');
        }
        if (j.error !== undefined && j.error !== 0) throw new Error('背包接口报错: ' + (j.msg || j.error));
        if(!j.data) throw Error('无法读取斗鱼背包'); const data = j.data;
        let list = data.list || data.propList || data.items || data.giftList || [];
        if (!Array.isArray(list)) list = Object.values(list);
        const bag = list.map((it) => ({
            giftType: Number(it.id !== undefined ? it.id : (it.propId !== undefined ? it.propId : (it.propsId || it.giftId))) || 0,
            name: String(it.name || it.propName || it.giftName || ('礼物' + it.id)),
            count: Number(it.count !== undefined ? it.count : (it.num !== undefined ? it.num : it.propCount)) || 0,
            batchInfo: it.batchInfo || {},
        })).filter((g) => g.giftType > 0 && g.count > 0);

        return bag;
    }

    // 粉丝牌打卡：粉丝家园签到 + 钻粉联赛签到（后者尽力而为，非钻粉房间会失败可忽略）
    function dyCtn() {
        let v = getCookie('acf_ccn');
        if (!v) {
            const t = new Date();
            t.setTime(t.getTime() + 108e5);
            document.cookie = 'acf_ccn=1; path=/; expires=' + t.toUTCString();
            v = '1';
        }
        return v;
    }
    async function dyCheckIn(roomId) {
        const call = (url) => gmRequest({
            method: 'POST', url,
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            data: 'ctn=' + encodeURIComponent(dyCtn()) + '&rid=' + roomId,
        }).then((r) => {
            let j = {};
            try { j = JSON.parse(r.responseText || '{}'); } catch (e) { /* 非 JSON */ }
            return j;
        });
        const results = [];
        const j1 = await call('https://www.douyu.com/japi/interactnc/web/fanshome/sign');
        results.push(j1.error === 0 ? '粉丝家园已签' : ('粉丝家园:' + (j1.msg || j1.error)));
        try {
            const j2 = await call('https://www.douyu.com/japi/interactnc/web/dfansact/userSign');
            if (j2.error === 0) results.push('钻粉联赛已签');
        } catch (e) { /* 忽略 */ }
        return results.join('，');
    }

    // 续牌礼物选择：优先按名字找荧光棒（数量最多的那种），其次历史 id 268/2358，最后用设置里指定的 id
    function dyFindRenewProp(bag) {
        const named = bag.filter((g) => /荧光棒/.test(g.name));
        if (named.length) {
            named.sort((a, b) => b.count - a.count);
            return named[0];
        }
        const byId = bag.find((g) => DOUYU_RENEW_PROPS.indexOf(g.giftType) >= 0);
        if (byId) return byId;
        if (Number(cfg.dyPropId)) {
            const p = bag.find((g) => g.giftType === Number(cfg.dyPropId));
            if (p) return p;
        }
        return null;
    }

    // 送礼（与 DouyuEx 同一个接口）
    async function dyDonate(propId, count, roomId) {
        const body = 'propId=' + propId + '&propCount=' + count + '&roomId=' + roomId + '&bizExt=%7B%22yzxq%22%3A%7B%7D%7D';
        const res = await gmRequest({
            method: 'POST',
            url: 'https://www.douyu.com/japi/prop/donate/mainsite/v1',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            data: body,
        });
        let j = {};
        try { j = JSON.parse(res.responseText || '{}'); } catch (e) { /* 非 JSON 响应 */ }
        const ok = j.msg === 'success' || j.error === 0;
        return { ok, msg: j.msg !== undefined ? j.msg : (j.error !== undefined ? String(j.error) : ('HTTP ' + res.status)) };
    }
const who=()=>IS_DOUYU?getCookie('acf_uid'):String(myUid()||'');
const account=who();
function guard(){if(!account||account!==who())throw Error('登录状态已改变，任务停止');}
async function huyaTarget(){
    const url=location.origin+'/'+room;
    const r=await fetch(url,{credentials:'same-origin',signal:AbortSignal.timeout(15000)});
    if(!r.ok||new URL(r.url).pathname.replace(/\/$/,'')!=='/'+room) throw Error('虎牙房间跳转或无效，请核对房间号');
    const html=await r.text();
    const pid=Number((html.match(/\bdata-lp=["'](\d+)["']/)||[])[1]);
    if(!Number.isSafeInteger(pid)||pid<=0) throw Error('无法确认虎牙主播 UID，请检查房间号');
    const nick=(html.match(/\bdata-nick=["']([^"']*)["']/)||[])[1]||'';
    return {pid,nick};
}
const readBag=()=>IS_DOUYU?dyGetBackpack(room):getBackpack();
const eligible=g=>job.scope==='all'||(IS_DOUYU?/荧光棒|鱼粮/.test(g.name):g.giftType===HULIANG_GIFT_ID||/虎粮/.test(g.name));
async function send(pid,id,count){
    guard();
    if(![Number(pid),id,count].every(n=>Number.isSafeInteger(n)&&n>0))throw Error('送礼参数无效');
    const result=IS_DOUYU?await dyDonate(id,count,pid):await sendGift(pid,id,count);
    if(!result.ok)throw Error(result.msg||'送礼失败');
}
async function prepare(){
    if(!account)throw Error('请先点击登录，在助手内登录后重试');
    if(!IS_DOUYU){
        if(!APPKEY||!CONSUME_GIFT_APPKEY)throw Error('缺少虎牙本地配置，请参阅 README。');
        await sleep(2500);
    }
    guard();
    const target=job.scope==='off'?null:IS_DOUYU?{pid:room,nick:''}:await huyaTarget();
    const badges=job.only?[]:(IS_DOUYU?await dyGetBadgeRooms():await getBadgeList());
    if(!job.only&&!badges.length)throw Error('没有读到粉丝牌，已停止。只想清空时请选择「仅清空」');
    const bag=await readBag();
    const item=IS_DOUYU?dyFindRenewProp(bag):bag.find(g=>g.giftType===HULIANG_GIFT_ID);
    if(!job.only&&(!item||item.count<badges.length))throw Error((IS_DOUYU?'荧光棒':'虎粮')+'不足（需要 '+badges.length+'，有 '+(item?item.count:0)+'），任务未开始');
    const totals=new Map();
    for(const g of bag) totals.set(g.giftType,(totals.get(g.giftType)||0)+g.count);
    const list=bag.filter(eligible).map(g=>g.name+' × '+g.count);
    const note=['账号 UID '+account];
    if(badges.length)note.push('打卡并续牌 '+badges.length+' 个，每个送 1 '+(IS_DOUYU?'根荧光棒':'个虎粮'));
    if(target){
        note.push('清空到房间 '+room+(IS_DOUYU?'':' · '+target.nick+' (UID '+target.pid+')'));
        note.push('当前可清空库存（续牌前）'+(list.join('、')||'无'));
    }
    async function run(){
        guard();
        let warnings=0;
        for(const [idx,b] of badges.entries()){
            guard();
            const name=b.nick||b.pid;
            try{log(name+' · '+(IS_DOUYU?await dyCheckIn(b.pid):(await checkIn(b.pid)==='done'?'已打卡':'打卡成功')))}
            catch(e){warnings++;log(name+' · 打卡失败 '+e.message)}
            await send(b.pid,item.giftType,1);
            totals.set(item.giftType,totals.get(item.giftType)-1);
            log('续牌成功 '+(idx+1)+'/'+badges.length+' · '+name);
            if(idx<badges.length-1)await sleep(3000+Math.random()*1500);
        }
        if(target){
            if(!IS_DOUYU&&(await huyaTarget()).pid!==target.pid)throw Error('主播已变化，取消清空');
            const latest=await readBag();
            let sent=0;
            for(const g of latest.filter(eligible)){
                let left=Math.min(g.count,totals.get(g.giftType)||0);
                while(left>0){
                    const n=IS_DOUYU?(Object.keys(g.batchInfo).length?left:1):Math.min(left,100);
                    await send(target.pid,g.giftType,n);
                    left-=n;sent+=n;totals.set(g.giftType,totals.get(g.giftType)-n);
                    log('房间 '+room+' 收到 '+g.name+' × '+n);
                    if(left)await sleep(IS_DOUYU?200:3000);
                }
            }
            log(sent?'清空共送出 '+sent+' 件':'没有剩余的可清空礼物');
        }
        post('done','任务完成'+(warnings?'，打卡异常 '+warnings+' 次':''));
    }
    function accept(e){
        if(e.data!==job.approval)return;
        window.chrome.webview.removeEventListener('message',accept);
        run().catch(fail);
    }
    window.chrome.webview.addEventListener('message',accept);
    post('ready',note.join('\n'));
}
prepare().catch(fail);
return true;
})(job)
