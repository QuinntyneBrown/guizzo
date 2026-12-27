import { Component,signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
const empty=()=>({id:'',title:'',priority:1,date:'',metric:'',unit:'',direction:'Increase',baseline:0,target:0,status:'Active'})
type Goal=ReturnType<typeof empty>
type Check={goal:string,value:number,note:string,time:string}
type State={goals:Goal[],checks:Check[],revision:number}
@Component({selector:'app-root',imports:[FormsModule],templateUrl:'./app.html',styleUrl:'./app.scss'})
export class App {
  state=signal<State|null>(null)
  error=signal('')
  draft=empty()
  values:Record<string,number>={}
  notes:Record<string,string>={}
  constructor(){void this.request()}
  async request(path='',body?:unknown){
    this.error.set('')
    try{
      const response=await fetch('/api'+(path?'/'+path+'/'+this.state()?.revision:''),path?
        {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
      if(!response.ok){
        this.error.set(await response.json().catch(()=>'Check the required fields.'))
        return false
      }
      this.state.set(await response.json())
      return true
    }catch{this.error.set('Cannot reach Guizzo. Reload to check the last save.');return false}
  }
  edit(g:Goal){this.draft={...g}}
  async save(){if(await this.request('goals',this.draft))this.draft=empty()}
  update(g:Goal,status:string){this.request('goals',{...g,status})}
  history(g:Goal){return this.state()?.checks.filter(c=>c.goal===g.id)??[]}
  progress(g:Goal){
    const c=this.history(g).at(-1)
    return c?Math.round(100*(c.value-g.baseline)/(g.target-g.baseline))+'%':'unknown'
  }
  async record(g:Goal){
    if(await this.request('checks',{goal:g.id,value:this.values[g.id],note:this.notes[g.id]})){
      delete this.values[g.id];delete this.notes[g.id]
    }
  }
}
