export const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
export async function request(path, options={}) {
  const response=await fetch(`${API}${path}`,{ ...options,headers:{'Content-Type':'application/json',...(options.token?{Authorization:`Bearer ${options.token}`} : {}),...options.headers} });
  const data=await response.json().catch(()=>({}));
  if(!response.ok) { const error=new Error(data.message || `Request failed (${response.status})`); error.status=response.status; throw error; }
  return data;
}
