export type AuthContext = {
  apiKey: string;
  apiUrl: string;
};

export function getAuthContext(): AuthContext {
  const apiKey = process.env.FIRMHOUND_API_KEY;
  if (!apiKey) {
    throw new Error(
      'FIRMHOUND_API_KEY environment variable is required. ' +
      'Set it to your Firmhound API key (fp_ prefix).'
    );
  }
  return {
    apiKey,
    apiUrl: process.env.FIRMHOUND_API_URL || 'https://api.firmhound.com',
  };
}
