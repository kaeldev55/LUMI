
export interface LocalChatResponse {
  text: string;
  source: "local-rule";
}

interface ResponseRule {
  matches: (message: string) => boolean;
  response: string;
}

const RULES: ResponseRule[] = [
  {
    matches: message =>
      /^(hi|hello|hey|halo|hai|p|yo)(\s|!|\.|$)/.test(message),
    response:
      "Halo! Aku LUMI, assistant Minecraft kamu. Ada yang ingin kamu tanyakan?"
  },
  {
    matches: message =>
      /\b(siapa kamu|who are you|what are you)\b/.test(message),
    response:
      "Aku LUMI, assistant yang sedang dikembangkan untuk Minecraft Bedrock. Saat ini aku berjalan dalam Local Mode dengan respons berbasis aturan sederhana."
  },
  {
    matches: message =>
      /\b(apa kabar|how are you|how's it going)\b/.test(message),
    response:
      "Aku berjalan normal! Local Mode aktif. Kamu bisa mencoba bertanya tentang fitur LUMI atau Minecraft."
  },
  {
    matches: message =>
      /\b(bantuan|help|commands|fitur|features|bisa apa|what can you do)\b/.test(message),
    response:
      "Saat ini aku bisa merespons sapaan, menjelaskan identitas dan mode LUMI, serta memberikan informasi bantuan dasar. Local Mode aktif tanpa koneksi AI cloud. Pembacaan dunia tersedia melalui menu World."
  },
  {
    matches: message =>
      /\b(minecraft|bedrock|addon|add-on)\b/.test(message),
    response:
      "Minecraft Bedrock menggunakan sistem add-on yang terdiri dari Behavior Pack dan Resource Pack. LUMI sedang dikembangkan sebagai assistant untuk lingkungan tersebut."
  },
  {
    matches: message =>
      /\b(lumi|local mode|offline)\b/.test(message),
    response:
      "LUMI saat ini menggunakan Local Mode. Respons yang kuberikan berasal dari aturan lokal, bukan model AI cloud. Fitur cloud masih dalam tahap pengembangan."
  },
  {
    matches: message =>
      /\b(terima kasih|makasih|thanks|thank you)\b/.test(message),
    response:
      "Sama-sama! Kalau ada yang ingin kamu tanyakan, kirim saja pesan berikutnya."
  },
  {
    matches: message =>
      /\b(selamat pagi|good morning)\b/.test(message),
    response:
      "Selamat pagi! LUMI siap menerima pesan dalam Local Mode."
  },
  {
    matches: message =>
      /\b(selamat malam|good evening|good night)\b/.test(message),
    response:
      "Selamat malam! Semoga sesi Minecraft-mu berjalan lancar."
  }
];

export class LocalChatResponder {
  respond(message: string): LocalChatResponse {
    if (typeof message !== "string") {
      throw new Error("Message must be a string.");
    }

    const normalized = message
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");

    if (normalized.length === 0) {
      throw new Error("Message cannot be empty.");
    }

    const matchedRule = RULES.find(rule =>
      rule.matches(normalized)
    );

    return {
      text: matchedRule?.response ??
        "Aku menerima pesanmu, tetapi Local Mode belum memiliki aturan respons untuk topik tersebut. Aku masih bisa membantu dengan sapaan, informasi dasar LUMI, dan bantuan Minecraft. Koneksi AI cloud belum aktif.",
      source: "local-rule"
    };
  }
}
