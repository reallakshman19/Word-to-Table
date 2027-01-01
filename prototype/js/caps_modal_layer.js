// Native modal top layer plus explicit keyboard wrap and trigger restoration.
// One helper is used by CAPS review dialogs and nested Word source previews.
const CapsModalLayer=(()=>{
    'use strict';
    const stack=[];
    const live=node=>node instanceof HTMLElement&&node.isConnected&&node.getClientRects().length>0&&
        getComputedStyle(node).visibility!=='hidden'&&!node.matches(':disabled')&&!node.closest('[hidden],[inert]');
    const top=()=>{while(stack.length&&(!stack.at(-1).isConnected||!stack.at(-1).open))stack.pop();return stack.at(-1);};
    function ordered(dialog){
        return [...dialog.querySelectorAll('button,input,select,textarea,a[href],summary,[tabindex],[contenteditable="true"]')]
            .filter(n=>live(n)&&n.tabIndex>=0)
            .sort((a,b)=>(a.tabIndex||Number.MAX_SAFE_INTEGER)-(b.tabIndex||Number.MAX_SAFE_INTEGER));
    }
    function open(dialog,{initialFocus=null,returnFocus=document.activeElement}={}){
        if(dialog.open)return;
        const onKey=e=>{
            if(e.key!=='Tab'||top()!==dialog)return;
            const nodes=ordered(dialog),active=document.activeElement,position=nodes.indexOf(active);
            if(!nodes.length){e.preventDefault();return;}
            if(position<0||(!e.shiftKey&&position===nodes.length-1)||(e.shiftKey&&position===0)){
                e.preventDefault();nodes[e.shiftKey?nodes.length-1:0].focus({preventScroll:true});
            }
        };
        dialog.addEventListener('keydown',onKey);
        dialog.addEventListener('close',()=>{
            dialog.removeEventListener('keydown',onKey);
            const i=stack.lastIndexOf(dialog);if(i>=0)stack.splice(i,1);
            const parent=top();
            if(live(returnFocus)&&(!parent||parent.contains(returnFocus)))returnFocus.focus({preventScroll:true});
        },{once:true});
        dialog.showModal();stack.push(dialog);
        if(live(initialFocus))initialFocus.focus({preventScroll:true});
    }
    return {open};
})();
