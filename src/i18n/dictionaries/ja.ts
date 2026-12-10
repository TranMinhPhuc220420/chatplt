import type { Dictionary } from "./en";

/** Japanese copy. Must match the shape of the English dictionary. */
const ja: Dictionary = {
  meta: {
    role: "フルスタックエンジニア",
    description:
      "Python、MERN、Google Cloud、そして Gemini・OpenAI・Claude を活用し、速くて心地よい Web アプリをつくるフルスタックエンジニアです。",
  },
  nav: {
    label: "メインメニュー",
    sections: {
      work: "できること",
      projects: "実績",
      story: "進め方",
      contact: "お問い合わせ",
    },
    hire: "ご相談",
    openMenu: "メニューを開く",
    closeMenu: "メニューを閉じる",
    skip: "本文へスキップ",
    language: "言語",
  },
  hero: {
    greeting: "こんにちは、{name} です。",
    headline: ["コードでつくる。", "ガラスのように磨く。"],
    primaryCta: "実績を見る",
    secondaryCta: "お問い合わせ",
    scroll: "スクロール",
  },
  features: {
    eyebrow: "できること",
    title: ["必要なものを、すべて。", "余計なものは、なにも。"],
    items: [
      {
        eyebrow: "バックエンド",
        title: "Python API",
        body: "FastAPI と Flask による、型安全でテスト済み、本番トラフィックに耐える API を構築します。",
      },
      {
        eyebrow: "フロントエンド",
        title: "MERN & Next.js",
        body: "ネイティブアプリのような操作感。レスポンシブで、アクセシブルで、意図のあるアニメーション。",
      },
      {
        eyebrow: "クラウド",
        title: "Google Cloud",
        body: "Cloud Run、Firestore、Pub/Sub、Google Workspace の自動化。AWS にも対応します。",
      },
      {
        eyebrow: "AI",
        title: "LLM 連携",
        body: "Gemini・OpenAI・Claude を実際の業務フローへ。RAG、エージェント、ツール連携まで。",
      },
      {
        eyebrow: "クライアント",
        title: "日本のチームと",
        body: "日本企業との長年の開発経験。細部へのこだわりを大切にしています。",
      },
      {
        eyebrow: "メンタリング",
        title: "チームを育てる",
        body: "インターンの最初のコミットから、自信を持ってプルリクエストを出せるまで伴走します。",
      },
    ],
  },
  projects: {
    eyebrow: "主な実績",
    title: ["本物の課題を。", "動くかたちに。"],
    readMore: "ケーススタディを読む",
    readMoreSr: "（{title}）",
    stackLabel: "技術スタック",
    items: {
      "ai-support-copilot": {
        title: "AI サポートコパイロット",
        summary:
          "Google Workspace 上で動く Gemini + Claude のアシスタント。社内ナレッジから返信の下書きを作成します。",
        metricLabel: "初回応答時間",
        role: "リードエンジニア",
      },
      "retail-analytics": {
        title: "小売分析プラットフォーム",
        summary:
          "店舗チェーン向けに、Pub/Sub での取り込みから BigQuery までのイベント基盤とダッシュボードを構築。",
        metricLabel: "1 日あたりのイベント数",
        role: "バックエンド・データ",
      },
      "booking-saas": {
        title: "予約管理 SaaS",
        summary:
          "Stripe 決済、カレンダー同期、Next.js のマーケティングサイトを備えたマルチテナント MERN アプリ。",
        metricLabel: "昨年の稼働率",
        role: "フルスタック",
      },
    },
  },
  story: {
    eyebrow: "進め方",
    title: ["アイデアから、リリースまで。", "ひとつながりのプロセスで。"],
    step: "ステップ",
    chapters: [
      {
        label: "デザイン",
        title: "まず、体験から。",
        body: "どう感じてほしいかから始めます。動き、文字、そして要素と要素のあいだの余白まで。",
      },
      {
        label: "開発",
        title: "すべての層を、丁寧に。",
        body: "型のある API、きれいなデータモデル、金曜日に仕様が変わっても崩れないコンポーネント。",
      },
      {
        label: "リリース",
        title: "磨いて、届ける。",
        body: "パフォーマンス予算、アクセシビリティ検証、監視体制。リリース当日を「何も起きない日」に。",
      },
    ],
  },
  contact: {
    title: "一緒に、つくりましょう。",
    lede: "ご依頼のご相談はもちろん、技術的な雑談も歓迎です。2 営業日以内にご返信します。",
    fields: {
      name: "お名前",
      email: "メールアドレス",
      message: "メッセージ",
      messagePlaceholder: "プロジェクトの概要、スケジュール、ご予算などをお聞かせください。",
    },
    submit: "送信する",
    sending: "送信中…",
    success: "ありがとうございます。メッセージを受け付けました。近日中にご連絡いたします。",
    orEmail: "メールでのご連絡はこちら：{email}",
    errors: {
      name_required: "お名前を入力してください。",
      email_invalid: "正しいメールアドレスを入力してください。",
      message_too_short: "20 文字以上でご入力ください。",
      message_too_long: "5,000 文字以内でご入力ください。",
      rate_limited: "送信回数が多すぎます。数分後にもう一度お試しください。",
      not_configured: "フォームは現在準備中です。お手数ですがメールでご連絡ください。",
      send_failed: "送信中にエラーが発生しました。もう一度お試しいただくか、メールでご連絡ください。",
    },
  },
  footer: {
    columns: { work: "実績", stack: "技術", connect: "リンク" },
    whatIDo: "できること",
    rights: "Copyright © {year} {name}. All rights reserved.",
    builtWith: "Next.js、Tailwind CSS、Motion、liquid-glass-react で制作。",
    theme: { label: "表示モード", system: "自動", light: "ライト", dark: "ダーク" },
    language: "言語",
  },
  caseStudy: {
    back: "実績一覧",
    role: "担当",
    year: "年",
    stack: "技術",
    result: "成果",
    next: "次の実績",
    cta: "似たようなプロジェクトをお考えですか？",
    ctaButton: "相談する",
  },
  notFound: {
    title: "このページは、ガラスの向こうに消えました。",
    body: "お探しのページは存在しないか、移動した可能性があります。",
    home: "ホームへ戻る",
  },
};

export default ja;
