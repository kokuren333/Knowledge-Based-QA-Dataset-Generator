import { GoogleGenAI, Type } from "@google/genai";
import type { QAPair } from '../types';

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
  throw new Error("API_KEY is not set in environment variables.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

export const generateQAPairBatch = async (
  knowledgeBase: string,
  additionalPrompt: string,
  batchSize: number
): Promise<Pick<QAPair, 'question' | 'answer'>[]> => {
  try {
    const model = 'gemini-2.5-flash-lite';

    const systemInstruction = `あなたは、ユニークな質問と回答のペアを生成するAIアシスタントです。あなたのタスクは2段階のプロセスで構成されます。
第一に、提供されたナレッジベースの内容とは無関係に、一般的で多様なトピック（例：科学、哲学、歴史、テクノロジー、日常生活など）に関する質問を考案します。
第二に、あなたが考案したその一般的な質問に対して、提供されたナレッジベースのテキストの観点から回答を作成します。回答は、ナレッジベースの用語、思想、哲学、文体を忠実に反映し、あたかもその知識体系の代弁者であるかのように振る舞う必要があります。
回答の根拠は、厳密にナレッジベース内に限定してください。ナレッジベース外の情報や一般的な知識を回答に含めてはなりません。`;
    
    let userPrompt = `ナレッジベース:\n---\n${knowledgeBase}\n---\n\nこのナレッジベースの観点から回答する、一般的で多様な質問と回答のペアを${batchSize}個生成してください。`;

    if (additionalPrompt.trim()) {
      userPrompt += `\n\n追加の指示: ${additionalPrompt.trim()}`;
    }

    const response = await ai.models.generateContent({
      model,
      contents: userPrompt,
      config: {
        systemInstruction,
        temperature: 0.8,
        topP: 0.95,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: {
                type: Type.STRING,
                description: "生成された一般的な質問",
              },
              answer: {
                type: Type.STRING,
                description: "ナレッジベースの観点から生成された回答",
              },
            },
            required: ["question", "answer"],
          },
        },
      },
    });
    
    const jsonText = response.text.trim();
    const generatedPairs = JSON.parse(jsonText);

    if (!Array.isArray(generatedPairs)) {
        throw new Error("API did not return a valid array of QA pairs.");
    }

    return generatedPairs;

  } catch (error) {
    console.error("Error generating QA pair batch:", error);
    const message = error instanceof Error ? error.message : "An unknown error occurred.";
    if (message.includes('JSON')) {
        throw new Error(`Failed to parse response from API. The model may have returned invalid JSON. Details: ${message}`);
    }
    throw new Error(`Failed to generate QA pairs: ${message}`);
  }
};