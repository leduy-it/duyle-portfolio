import test from 'node:test'
import assert from 'node:assert/strict'
import { shouldSearchWeb, parseWebResults } from '../src/lib/chat/web-search'
import { consumeChatStream } from '../src/lib/chat/stream'

test('web search distinguishes owner knowledge, general questions and explicit/current lookup',()=>{
  assert.equal(shouldSearchWeb('What does Michael build?'),false)
  assert.equal(shouldSearchWeb('Show me Duy’s photos'),false)
  assert.equal(shouldSearchWeb('hi'),false)
  assert.equal(shouldSearchWeb('Explain hybrid RAG and cite sources'),true)
  assert.equal(shouldSearchWeb('Tìm trên mạng về HUST hackathon'),true)
  assert.equal(shouldSearchWeb('Latest AI research papers this week'),true)
})
test('only bounded public HTTPS evidence becomes a citation; unsafe/private/duplicates are rejected',()=>{
 const entries=parseWebResults({data:[{title:'Official guide',url:'https://docs.example.com/rag',description:'Useful evidence'},{title:'dup',url:'https://docs.example.com/rag'}, {title:'local',url:'https://127.0.0.1/private'},{title:'IPv6',url:'https://[::1]/'}, {title:'auth',url:'https://user:pass@example.com/'},{title:'bad',url:'javascript:alert(1)'}]})
 assert.deepEqual(entries.map(e=>e.url),['https://docs.example.com/rag'])
 assert.equal(entries[0].text,'Useful evidence')
})
test('stream transports verified citations separately from model text',async()=>{
 const body=new ReadableStream<Uint8Array>({start(c){c.enqueue(new TextEncoder().encode('data: {"delta":"Evidence here."}\n\nevent: sources\ndata: {"sources":[{"title":"Docs","url":"https://docs.example.com/rag"}]}\n\nevent: done\ndata: [DONE]\n\n'));c.close()}})
 let sources:unknown=[]
 assert.equal(await consumeChatStream(body,()=>{},value=>{sources=value}),'Evidence here.')
 assert.deepEqual(sources,[{title:'Docs',url:'https://docs.example.com/rag'}])
})

test('search uses existing Jina key, caches evidence and degrades honestly on a provider outage',async()=>{
 const {searchWeb}=await import('../src/lib/chat/web-search')
 const originalFetch=global.fetch
 const originalKey=process.env.JINA_API_KEY
 process.env.JINA_API_KEY='unit-test-only'
 let calls=0
 try{
  global.fetch=async (url,init)=>{
   calls++
   assert.match(String(url),/^https:\/\/s\.jina\.ai\/\?q=/)
   assert.equal(new Headers(init?.headers).get('Authorization'),'Bearer unit-test-only')
   return Response.json({data:[{title:'Docs',url:'https://docs.example.com/official',description:'A retrieval guide'}]})
  }
  const question='Explain retrieval with official documentation sources'
  assert.equal((await searchWeb(question)).status,'ok')
  assert.equal((await searchWeb(question)).status,'ok')
  assert.equal(calls,1)
  global.fetch=async()=>new Response('',{status:503})
  assert.equal((await searchWeb('Search for new papers on a different topic')).status,'unavailable')
 }finally{global.fetch=originalFetch;if(originalKey)process.env.JINA_API_KEY=originalKey;else delete process.env.JINA_API_KEY}
})
