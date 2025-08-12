
// Teachable Machine モデルの場所（同一サイト配下推奨）
const MODEL_BASE_URL = "./tm_model"; // /tm_model/model.json と /tm_model/metadata.json を参照

// クラス名（TMのmetadata.jsonの順と合わせる）
const CLASS_NAMES = ["スヤスヤ", "あそぶ", "ちょうだい", "ドキドキ"];

// 推論の更新間隔（ミリ秒）
const PRED_INTERVAL_MS = 150;

// ログの保存キー（localStorage）
const STORAGE_KEY = "neko_mood_logs_v1";
