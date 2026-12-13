/**
 * Reads the service account from env. Accepts either the three separate variables, or the whole
 * downloaded JSON pasted into FIREBASE_SERVICE_ACCOUNT or FIREBASE_PRIVATE_KEY.
 */
export function readServiceAccount(env: NodeJS.ProcessEnv = process.env) {
  let projectId = env.FIREBASE_PROJECT_ID || env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  let clientEmail = env.FIREBASE_CLIENT_EMAIL;
  let privateKey = env.FIREBASE_PRIVATE_KEY?.trim().replace(/^"|"$/g, "");
  for (const raw of [env.FIREBASE_SERVICE_ACCOUNT, env.FIREBASE_PRIVATE_KEY]) {
    const text = raw?.trim();
    if (!text?.startsWith("{")) continue;
    try {
      const json = JSON.parse(text) as { project_id?: string; client_email?: string; private_key?: string };
      projectId = env.FIREBASE_PROJECT_ID || json.project_id || projectId;
      clientEmail = json.client_email || clientEmail;
      privateKey = json.private_key;
      break;
    } catch {
      throw new Error("The service-account JSON in your environment variables isn't valid JSON. Paste the whole file again.");
    }
  }
  privateKey = privateKey?.replace(/\\n/g, "\n");
  return { projectId, clientEmail, privateKey };
}
