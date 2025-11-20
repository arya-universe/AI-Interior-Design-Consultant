import { GoogleGenAI, Type } from "@google/genai";

// Initialize the client with the API key from the environment
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Edits/Reimagines a room using gemini-2.5-flash-image
 */
export const generateRoomDesign = async (
  imageBase64: string,
  prompt: string
): Promise<string> => {
  try {
    // Clean base64 string if it has prefix
    const cleanBase64 = imageBase64.split(',')[1] || imageBase64;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image', // Optimized for image inputs/editing
      contents: {
        parts: [
          {
            inlineData: {
              data: cleanBase64,
              mimeType: 'image/jpeg', // Assuming jpeg for simplicity, API handles standard types
            },
          },
          {
            text: `Act as an expert interior designer. ${prompt}. Ensure the structural layout of the room (walls, windows, doors) remains exactly the same. Only change the furniture, colors, textures, and decor. High photorealism.`,
          },
        ],
      },
    });

    // Extract image from response
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/jpeg;base64,${part.inlineData.data}`;
      }
    }

    throw new Error("No image generated in response");
  } catch (error) {
    console.error("Error generating design:", error);
    throw error;
  }
};

/**
 * Chat with the consultant using gemini-2.5-flash with Search Grounding
 */
export const chatWithConsultant = async (
  history: { role: string; parts: { text: string }[] }[],
  message: string
): Promise<{ text: string; sources?: { title: string; uri: string }[] }> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        ...history,
        { role: 'user', parts: [{ text: message }] }
      ],
      config: {
        systemInstruction: "You are a helpful interior design shopping assistant. You help users find items they see in designs or suggest products. Keep answers concise and helpful.",
        tools: [{ googleSearch: {} }],
      },
    });

    const text = response.text || "I'm sorry, I couldn't generate a response.";
    
    // Extract grounding metadata
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = groundingChunks
      .filter((chunk: any) => chunk.web?.uri && chunk.web?.title)
      .map((chunk: any) => ({
        title: chunk.web.title,
        uri: chunk.web.uri,
      }));

    return { text, sources };
  } catch (error) {
    console.error("Error in chat:", error);
    throw error;
  }
};

/**
 * Analyze image using gemini-3-pro-preview
 */
export const analyzeRoom = async (imageBase64: string): Promise<string> => {
  try {
    const cleanBase64 = imageBase64.split(',')[1] || imageBase64;
    const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: {
            parts: [
                {
                    inlineData: {
                        data: cleanBase64,
                        mimeType: 'image/jpeg',
                    }
                },
                {
                    text: "Analyze this room. Describe the current style, the lighting conditions, and the key furniture pieces present. Be brief."
                }
            ]
        }
    });
    return response.text || "Could not analyze image.";
  } catch (error) {
      console.error("Error analyzing room", error);
      return "Analysis unavailable.";
  }
}
