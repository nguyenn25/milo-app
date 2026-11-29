import { Platform } from 'react-native';
import { models, useLLMChatSession } from 'react-native-executorch';
import { getTimeOfDay, pickDialogue } from '../state/miloMachine';
import { MiloState } from '../types/milo';

export function useMiloChat(milo: MiloState, aiEnabled: boolean) {
  const shouldLoadNative = Platform.OS !== 'web' && milo.isPro && aiEnabled;

  const session = useLLMChatSession(
    shouldLoadNative ? models.llm.LFM2_5_1_2B.DEFAULT : undefined,
    {
      initialMessages: [
        {
          role: 'system',
          content: [
            `You are Milo, an empathetic companion in her ${milo.form} form.`,
            `Current user balance — Soma: ${milo.meters.soma}%, Logos: ${milo.meters.logos}%, Philia: ${milo.meters.philia}%.`,
            'Reply in 1 to 2 warm, grounded sentences. Never sound clinical or robotic.',
          ].join(' '),
        },
      ],
      generationConfig: {
        temperature: 0.6,
        maxNewTokens: 120,
      },
    }
  );

  const sendMessage = async (
    userText: string,
    onToken?: (partialReply: string) => void
  ): Promise<string> => {
    // Fallback on web (GitHub Pages), free tier, or while model is downloading
    if (!shouldLoadNative || !session.isReady || !session.sendMessage) {
      const fallback = pickDialogue(milo, getTimeOfDay());
      onToken?.(fallback);
      return fallback;
    }

    let streamed = '';
    await session.sendMessage(userText, (token) => {
      streamed += token;
      onToken?.(streamed);
    });

    return streamed.trim();
  };

  return {
    sendMessage,
    isReady: session.isReady,
    downloadProgress: session.downloadProgress, // 0 to 1
    isNativeSupported: Platform.OS !== 'web',
  };
}