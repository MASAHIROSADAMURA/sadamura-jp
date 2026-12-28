// サービスの頁（/services・/en/services・/zh/services）の表示の切り替え。
// true のあいだ、3 頁は頁の名と準備中の 1 文だけを出す（本文・価格・サービスの構造化データは出さない）。
// 元の本文は各頁のファイルにそのまま残してある。戻すときは false にする。
export const SERVICES_PAUSED: boolean = false;
