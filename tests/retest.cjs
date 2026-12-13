module.exports=({cases,ui,page,assert,select})=>{
 cases.splice(1)
 ui("post('fixture')")
 assert('inner address-only workspace offers Playtest', "!!document.querySelector('aside [data-a=playtest]')",'page',1900,'retest22')
 page("document.querySelector('aside [data-a=playtest]').click()")
 assert('blank task is editable without opening settings',"document.querySelector('#testGoal').value===''&&!document.querySelector('#takeScreens').checked",'page',400,'retask22')
 page("let t=document.querySelector('#testGoal');t.value='Find a rain jacket';t.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-a=startTest]').click()")
 page("document.querySelector('[data-a=moment]').click();document.querySelector('#momentText').value='The label does not mention jackets.';document.querySelector('dialog form').requestSubmit()")
 page("document.querySelector('[data-a=finishTest]').click();document.querySelector('#resultChoice').value='Blocked';document.querySelector('dialog form').requestSubmit()")
 assert('originally hidden outcome is visible and saved', "document.querySelector('.testResult').innerText.includes('Blocked')&&document.querySelector('.eventList').innerText.includes('jackets')",'page',520,'retestResult')
 page("document.querySelector('.shareBtn').click()")
 assert('inner Share has one visible primary save', "document.querySelector('dialog [data-a=saveTest]').getBoundingClientRect().width>0&&document.querySelector('dialog [data-a=fullReview]')!==null",'page',350,'reshare22')
}
