import { getTimeOfDay, pickDialogue } from '../state/miloMachine';
import { MiloState } from '../types/milo';

export function useMiloChat(milo: MiloState, _aiEnabled: boolean) {
  const sendMessage = async (
    _userText: string,
    onToken?: (partialReply: string) => void
  ): Promise<string> => {
    const fallback = pickDialogue(milo, getTimeOfDay());
    onToken?.(fallback);
    return fallback;
  };

  return {
    sendMessage,
    isReady: false,
    downloadProgress: 0,
    isNativeSupported: false,
  };
}
