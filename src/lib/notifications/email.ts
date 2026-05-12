type GameInviteEmailInput = {
  to: string;
  inviterName: string;
  mode: string;
  gameId: string;
  appUrl?: string;
};

export async function sendGameInviteEmail(input: GameInviteEmailInput): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const appUrl = input.appUrl ?? process.env.NEXTAUTH_URL ?? "";

  if (!apiKey || !from || !appUrl) {
    return;
  }

  const inviteUrl = `${appUrl.replace(/\/$/, "")}/inbox`;

  const subject = `${input.inviterName} invited you to a darts game`;
  const text = `${input.inviterName} invited you to a ${input.mode} game.\n\nOpen invite: ${inviteUrl}\nGame: ${input.gameId}`;

  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [input.to],
      subject,
      text,
    }),
  });
}
