// The hidden page that plays music, opened by openPlayer in services/platform.ts: it does what the tabs and the window of the toolbar's icon tell, and tells them how it goes.
import type { Message } from "@/services/music";
import type { Command } from "@/services/player";
import { listenNow, onPlaying, playing, run } from "@/services/player";

const channel = new BroadcastChannel("music");
const post = (message: Message) => channel.postMessage(message);

onPlaying((state) => post({ state }));
channel.onmessage = ({ data }: MessageEvent<Command | Message>) => {
  if (!("do" in data)) return;
  if (data.do === "tell") post({ state: playing() });
  else if (data.do === "listen") post({ sound: listenNow() });
  else run(data);
};
