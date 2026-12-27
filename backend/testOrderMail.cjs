const path=require('path');
require('dotenv').config({path:path.join(__dirname,'.env')});
const {render,send}=require('./utils/orderMail');
const order={_id:'DEMO-1001',address:{fullName:'Akki',street:'Demo Street',city:'Kolkata',state:'West Bengal',postalCode:'700001',country:'India'},
  items:[{productId:'demo',qty:1,price:41999}],subtotal:41999,coupon:'NEST10',discount:500,delivery:0,totalAmount:41499,paymentMethod:'COD'};
const content=render(order,new Map([['demo','iPhone 13 Pro']]));
console.log('Automatic confirmations enabled:',process.env.SHOPNEST_EMAIL==='true');
if(process.argv.includes('--send')){
  send(process.env.GMAIL_USER,{...content,subject:'[Preview] '+content.subject}).then(()=>console.log('Sample sent to your configured Gmail account.')).catch(e=>{console.error('Mail failed:',e.code||e.name);process.exitCode=1;});
}else console.log(content.text);
