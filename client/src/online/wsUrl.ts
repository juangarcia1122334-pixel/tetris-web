export function getBattleWsUrl(token: string): string {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  const host = window.location.host;
  return `${proto}//${host}/ws/battle?token=${encodeURIComponent(token)}`;
}
