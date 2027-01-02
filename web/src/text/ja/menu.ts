import type { MenuWords } from '../en/menu'
import { problems } from '.'

const cursor = { name: 'カーソル', of: { block: 'ブロック', bar: '縦線', underscore: '下線' } }
const lightAndDark = { light: 'ライト', dark: 'ダーク' }
const plainWords = { name: 'やさしい言葉' }

const hosts = {
  whale: 'くじら',
  claudia: 'クローディア',
  gipity: 'ジピティ',
  twin: 'ふたご',
  wen: 'ウェン嬢',
  moon: 'つきの',
  axe: 'アックス',
  fennec: 'フェネック',
  ernestine: 'アーネスティン',
  sprout: 'ふたば',
  conch: 'ほら貝',
  gale: 'ゲイル',
  bunny: 'うさぎ',
  woolly: 'もこもこ',
  noodle: 'ヌードル',
  callie: 'カリオペ',
}
const talk = { name: '話す頻度', of: { chatty: 'よく', usual: 'ときどき', quiet: 'たまに' } }

const words: MenuWords = {
  theme: 'テーマ',
  themes: {
    book: 'プリント',
    terminal: 'ターミナル',
    crt: 'ブラウン管',
    editor: 'エディタ',
    research: '論文',
    garden: '庭',
    toybox: 'おもちゃ箱',
    film: 'フィルム',
    stream: 'ライブ配信',
    novel: 'ノベルゲーム',
    random: 'ランダム',
  },
  look: '配色',
  looks: {
    book: {
      palettes: { light: '紙', dark: '画面' },
      options: {
        paper: { name: '模様', of: { blank: '無地', dotted: 'ドット', squared: '方眼' } },
        holes: { name: '両端の穴' },
      },
    },
    terminal: {
      palettes: lightAndDark,
      options: {
        transparency: { name: '透明度' },
        background: { name: '背景', of: { moving: '動く', still: '静止', none: 'なし' } },
        cursor,
      },
    },
    crt: {
      palettes: { green: 'グリーン', amber: 'アンバー' },
      options: {
        scanlines: { name: '走査線' },
        corners: { name: '四隅の影' },
        glow: { name: 'にじみ' },
        cursor,
      },
    },
    editor: {
      palettes: lightAndDark,
      options: {
        style: { name: 'スタイル', of: { panels: 'パネル', islands: 'アイランド' } },
        size: { name: '文字サイズ', of: { small: '小', medium: '中', large: '大' } },
        numbers: { name: '行番号' },
        cursor,
      },
      panes: {
        explorer: 'エクスプローラー',
        project: 'プロジェクト',
        shop: '拡張機能',
        plugins: 'プラグイン',
        controls: '操作',
        agents: 'エージェント',
        notes: 'メモ',
        terminal: 'ターミナル',
        training: '学習',
        skills: 'スキル',
        memory: '記憶',
        handover: '引き継ぎ',
      },
    },
    research: {
      palettes: lightAndDark,
      options: {
        map: {
          name: 'カラーマップ',
          of: { viridis: 'Viridis', magma: 'Magma', cividis: 'Cividis', blues: 'ブルー' },
        },
        curve: { name: '収入の曲線' },
        lines: { name: '行番号' },
      },
      panes: {
        figure: '図',
        table: '表',
        lead: '\u3000',
        controls: '操作',
        shop: '道具とアップグレード',
        income: '直近1分間の収入',
        time: '時間（秒）',
        keywords: 'キーワード：',
        comma: '、',
        verdicts: [
          '査読中',
          '査読者1: 採録',
          '査読者2: 断固不採録',
          '回答書を送付',
          '査読者2: どちらかといえば不採録',
          '査読者2: 納得はしていないが、もうよい',
          '採録（ポスター）',
        ],
        equal: '* あなたとエージェントの貢献は同等である。',
      },
    },
    garden: {
      palettes: { light: '昼', dark: '夜' },
      options: {
        season: { name: '季節', of: { spring: '春', summer: '夏', autumn: '秋', winter: '冬' } },
        breeze: { name: 'そよ風' },
        words: plainWords,
      },
    },
    toybox: {
      palettes: { light: '日の光', dark: 'ランプの光' },
      options: {
        felt: { name: 'フェルト', of: { green: '緑', blue: '青', red: '赤', grey: 'グレー' } },
        wood: { name: '机', of: { oak: 'オーク', walnut: 'ウォルナット', white: '白' } },
        words: plainWords,
      },
    },
    film: {
      palettes: { light: 'ライトテーブル', dark: '暗室' },
      options: {
        style: { name: 'フィルム', of: { vivid: '鮮やかなカラー', mono: '白黒' } },
        leaks: { name: '光漏れ' },
        words: plainWords,
      },
    },
    stream: {
      palettes: { light: '昼', dark: '夜' },
      options: {
        host: { name: '配信者', of: hosts },
        talk,
        ticker: { name: 'テロップ' },
      },
    },
    novel: {
      palettes: { light: '昼', dark: '夜' },
      options: {
        host: { name: 'ヒロイン', of: hosts },
        talk,
        paper: { name: '紙', of: { solid: '不透明', sheer: '半透明' } },
      },
    },
  },
  numbers: '大きな数',
  notations: {
    short: '短く',
    names: '単位名',
    scientific: '指数',
    engineering: '工学',
    letters: 'アルファベット',
  },
  tabs: { look: '外観', sound: '音', keys: 'キー', save: 'セーブ', about: '情報' },
  keys: 'キー',
  keysAbout: '道具のキーは、各ゲームの遊び方にもあります。',
  anywhere: 'どこでも',
  global: [
    ['?', '遊び方'],
    ['[ ]', '前または次のページ'],
    ['M', '音のオンとオフ'],
  ],
  sound: '音',
  music: '音楽',
  effects: '効果音',
  silent: '消音モードでは、ゲームの音も消えます。',
  background: 'バックグラウンドでも音楽',
  backgroundNote: '別のタブにいるあいだも流れます',
  story:
    '答えを待っているすべての人へ。AIが考えているあいだに、パズルをいくつかどうぞ。エージェントに任せてもかまいません。',
  privacy:
    '広告もトラッキングもありません。登録なしで遊べて、進み具合はこのブラウザに保存されます。',
  source: '無料でオープンソース、MITライセンスです。',
  code: 'ソースコード',
  version: (number) => `バージョン ${number}`,
  commit: (short) => `このバージョンのソースコード、${short}`,
  news: {
    heading: '新着情報',
    all: '新着情報を見る',
    next: '次へ',
    done: '遊ぶ',
    tryIt: '試す',
    back: '元に戻す',
    page: (at, all) => `${at} / ${all}`,
  },
  report: {
    tabs: { problem: '問題を報告', idea: 'アイデア', words: '言葉の改善' },
    problem:
      '下の情報を入力した状態で GitHub の投稿画面を開きます。投稿にはアカウントが必要です。投稿すると誰でも内容を読めます。',
    include: 'セーブデータを添付する',
    unavailable: 'セーブデータを読み込めませんでした。添付せずに報告できます。',
    long: 'リンクにセーブデータが収まりません。ここでコピーして、フォームに貼り付けてください。',
    idea: 'もっと面白くするアイデアはありますか？ ページとバージョンは入力済みです。GitHub のアカウントで投稿すると、内容が公開されます。',
    words:
      '不自然な言い回しや間違いがありましたか？ 下の情報は入力済みです。GitHub のアカウントで投稿すると、内容が公開されます。',
    suggest: '言葉がおかしい？',
    language: '言語',
    where: 'ページ',
    version: 'バージョン',
    setup: '環境',
    go: 'GitHubへ',
  },
  save: {
    heading: 'セーブデータ',
    about: '一手ごとに、このブラウザに自動で保存されます。',
    copy: 'セーブデータをコピー',
    review: 'セーブを確認',
    paste: 'ここにセーブデータを貼り付け',
    load: 'これで上書きする',
    refused: (problem) => `上書きしませんでした。${problems[problem]}。`,
    startOver: '最初からやり直す',
    confirm: 'すべて消してやり直す',
    file: {
      why: 'ブラウザのデータを消すと、セーブも消えることがあります。ファイルにも控えを残しておきましょう。',
      create: 'ファイルにコピーを取る',
      choose: '持っているファイルを使う',
      kept: (file, at) => `30秒ごとに${file}へコピーしています。最後は${at}。`,
      linked: (file) => `つながりました。30秒ごとに${file}へコピーします。`,
      stop: 'コピーをやめる',
      asleep: (file) => `ブラウザが、${file}の許可をもう一度求めています。`,
      allow: '許可する',
      differs: (file) => `${file}には別のゲームが入っています。選ぶまでコピーはしません。`,
      compare: '選ぶ',
      lost: (file) =>
        `${file} が見つからないか、書き込めません。ファイルを選び直すとバックアップを再開できます。`,
      refused: (problem) =>
        `そのファイルは使いませんでした。${problem === 'unusable' ? 'ブラウザが書き込めません' : problems[problem]}。`,
      download: 'コピーをダウンロード',
      open: 'コピーを開く',
      suggest: 'ゲームはこのブラウザにしかありません。ファイルにコピーを取りますか？',
      later: 'あとで',
      manual:
        'このブラウザではセーブファイルを自動更新できません。続きも残すには、もう一度ダウンロードしてください。',
      restore:
        '復元するには「メニュー → セーブ」でファイルを開きます。両方の記録を比べてから選べます。',
      last: (at) =>
        `前回ダウンロードを押したのは${at}です。保存できたか、ブラウザのダウンロード履歴で確認してください。`,
    },
    versus: {
      imported: '読み込むセーブ',
      replace: '2つのセーブを見比べてください。読み込むと、このブラウザのセーブが上書きされます。',
      heading: 'どちらを続けますか？',
      about: (file) =>
        `このブラウザと${file}には、違うゲームが入っています。選ばなかったほうは上書きされます。`,
      here: 'このブラウザ',
      there: 'ファイル',
      parameters: 'パラメータ',
      version: 'バージョン',
      generation: '世代',
      open: '遊んだ時間',
      at: '最後に遊んだ日時',
      keep: 'こちらを続ける',
    },
  },
}

export default words
