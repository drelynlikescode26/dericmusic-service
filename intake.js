(() => {
 const form=document.querySelector('#delivery');
 const endpoint=window.DERIC_INQUIRY_CONFIG?.endpoint;
 if(!/^https:\/\/formspree\.io\/f\/[a-zA-Z0-9]+$/.test(endpoint||''))return;
 const choice=form.elements.namedItem('package');
 const key=new URLSearchParams(location.search).get('package');
 if([...choice.options].some(option=>option.value===key))choice.value=key;
 function instructions(){
   const group=choice.selectedOptions[0].dataset.group;
   if(choice.value==='custom-hook'){
     document.querySelector('#instructions').textContent='Share your beat and references. In the notes, include your concept, deadline and how you plan to use the hook. I’ll confirm the scope before I start.';
     return;
   }
   document.querySelector('#instructions').textContent=({
    writing:'Share your beat and any melody or voice memo you have. Tell me what the song is about.',
    vocals:'Share the beat or demo. Include the key, BPM and where my part should start if you know them.',
    mixing:'Share dry vocal WAVs and the stereo beat, all exported from the same starting point. Include your rough mix if available.'
   })[group]||'Choose your package to see which files to include.';
 }
 choice.onchange=instructions;
 instructions();
 const status=document.querySelector('#delivery-status');
 const send=form.querySelector('button');
 const link=form.elements.namedItem('files');
 const id='brief-'+crypto.randomUUID();
 let busy=false;
 function validate(){
   let valid=false;
   try {const u=new URL(link.value);valid=u.protocol==='https:'&&!u.username&&!u.password&&u.hostname.includes('.')}catch{}
   link.setCustomValidity(valid||!link.value?'':'Use a secure sharing link starting with https://');
   for(const name of ['name','direction']){
     const field=form.elements.namedItem(name);
     field.setCustomValidity(field.value.trim()||!field.value?'':'Please fill in this field.');
   }
 }
 form.oninput=validate;
 form.onsubmit=async e=>{
   e.preventDefault();
   if(busy||form.elements.namedItem('_gotcha').value)return;
   validate();
   if(!form.reportValidity())return;
   const data=new FormData(form);
   const title=choice.selectedOptions[0].textContent;
   data.set('package_name',title);
   data.set('brief_reference',id);
   data.set('inquiry_type','order_materials');
   data.set('payment_status','Unverified. Match checkout email and package in Stripe before starting work.');
   data.set('_subject','Project files | '+title+' | Check payment in Stripe');
   busy=true;send.disabled=true;status.textContent='Sending your project…';
   const controller=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),20000);
   try {
     const response=await fetch(endpoint,{method:'POST',headers:{Accept:'application/json'},body:data,signal:controller.signal});
     if(!response.ok||(await response.json()).ok!==true)throw Error();
     form.hidden=true;
     document.querySelector('#brief-reference').textContent=id;
     const done=document.querySelector('#delivery-done');done.hidden=false;done.focus();
     form.reset();
   }catch{
     busy=false;send.disabled=false;
     status.textContent='I couldn’t confirm delivery. Your details are still here. Try again or email contact@dericmusic.com.';
     status.focus();
   }finally{clearTimeout(timeout)}
 };
 document.querySelector('#delivery-help').hidden=true;
 form.hidden=false;
})();
