import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {test as base} from '@playwright/test'

export class Guizzo {
  constructor(page,db){ this.page=page; this.db=db }
  async start(){
    this.proc=spawn('dotnet',['api/bin/Debug/net10.0/Guizzo.dll'],{
      env:{...process.env,GUIZZO_DB:this.db},stdio:['ignore','pipe','inherit']})
    let logs=''
    for await (const chunk of this.proc.stdout.iterator({destroyOnReturn:false})){
      logs+=chunk
      const url=logs.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0]
      if(url){ this.proc.stdout.resume(); await this.page.goto(url); return }
    }
    throw Error(logs)
  }
  async stop(){
    if(this.proc.exitCode===null){const exit=once(this.proc,'exit');this.proc.kill();await exit}
  }
  input(name){return this.page.getByLabel(name,{exact:true})}
  click(name){return this.page.getByRole('button',{name,exact:true}).click()}
  async goal(){
    for(const [name,value] of Object.entries({'Goal title':'Grow readership',Metric:'Readers',Unit:'people',Baseline:'10',Target:'30','Target date':'2030-03-04'}))
      await this.input(name).fill(value)
    await this.click('Save goal')
  }
}
export const test=base.extend({app:async({page},use,info)=>{
  const app=new Guizzo(page,info.outputPath('test.db'))
  try{await app.start();await use(app)}finally{await app.stop()}
}})
