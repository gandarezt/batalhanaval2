
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function getBattleCommentary(event: string, playerName: string) {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Gera uma frase curta e engraçada ou provocadora em Português de Portugal para um jogo de Batalha Naval. 
      Evento: ${event} por parte de ${playerName}. 
      O tema deve ser náutico e competitivo. Máximo 15 palavras.`,
      config: {
        temperature: 0.8,
        systemInstruction: "És o Almirante de Ferro, um comentador de batalhas navais sarcástico e entusiasta."
      }
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Commentary Error:", error);
    return null;
  }
}
