import {pathToFileURL} from 'node:url';
const url = 'https://empowerxrp.base44.app/api/functions/growthAssistant';
export async function tick(env = process.env, request = fetch) {
  if (!env.ACTIONS_ID_TOKEN_REQUEST_TOKEN || !env.ACTIONS_ID_TOKEN_REQUEST_URL)
    throw Error('GitHub Actions identity required');
  const identity = new URL(env.ACTIONS_ID_TOKEN_REQUEST_URL);
  if (identity.protocol !== 'https:') throw Error('Insecure identity endpoint');
  identity.searchParams.set('audience','https://empowerxrp.app/worker');
  const jwt = await request(identity, {redirect:'error',signal:AbortSignal.timeout(10000),
    headers:{Authorization:'Bearer '+env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}});
  if (!jwt.ok) throw Error('GitHub identity HTTP '+jwt.status);
  const {value} = await jwt.json();
  if (!value) throw Error('No GitHub identity');
  const response = await request(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(165000),
    headers:{'Content-Type':'application/json','X-Growth-OIDC':value},
    body:JSON.stringify({action:'github_tick'})});
  const result = await response.json().catch(()=>null);
  if (!response.ok || result?.ok !== true || result.run !== env.GITHUB_RUN_ID ||
      !Number.isFinite(Date.parse(result.heartbeat)))
    throw Error('Scheduler HTTP '+response.status+' or missing completion receipt');
  console.log(JSON.stringify({run:result.run,heartbeat:result.heartbeat}));

}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  tick().catch(e=>{console.error(e.message);process.exitCode=1;});
}
