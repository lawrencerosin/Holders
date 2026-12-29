import { afterRenderEffect, Component, ElementRef, Input, Renderer2, ViewChild } from "@angular/core";
import { RouterOutlet } from "@angular/router";
@Component({
   selector: "property-menu",
   template:"<select #propertyList name='propertyList'></select><router-outlet></router-outlet>",
   imports: [RouterOutlet]
})
export class PropertyMenu{
   @Input() database:string="";
   @Input() chart:string="";
  
   async displayProperties(database:string, chart:string){
       const properties=await fetch(`http://localhost:9000/properties?database=${database}&chart=${chart}`);
       const names=await properties.json();
      const propertyList:HTMLSelectElement=document.getElementById("propertyList") as HTMLSelectElement;
       for(let position:number=0; position<names.length; position++){
         const property:HTMLOptionElement=document.createElement("option") as HTMLOptionElement;
         property.value=property.textContent=names[position];
         propertyList.appendChild(property);
       }
   }
    

}