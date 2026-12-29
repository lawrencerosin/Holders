import { Component,  viewChild, createComponent, ViewContainerRef, ApplicationRef} from "@angular/core";
import { Condition } from "../condition/condition";
import { Assignment } from "./assignment";
import { first } from "rxjs";
@Component({
    selector:"record-changes",
    imports:[Condition],
    template: "<form id='changes' #changes><span ><input type='text' placeholder='Property'/>=<input type='text' placeholder='Value'/><button #removal (click)='removeAssignment(removal)'  type='button'>Remove Assignment</button></span><button type='button' #assignmentAdder (click)='addAssignment(assignmentAdder)'>Add Assignment</button><condition></condition></form>"
})
export class RecordChanges{
     
    addAssignment(assignmentAdder:HTMLButtonElement){
        const changes:HTMLFormElement=assignmentAdder.parentElement as HTMLFormElement;
        const firstAssignment:HTMLSpanElement=changes.children[0] as HTMLSpanElement;
        const newAssignment:HTMLSpanElement=firstAssignment.cloneNode(true) as HTMLSpanElement;
        firstAssignment.after(newAssignment);
        
    }
    removeAssignment(removal:HTMLButtonElement){
      
       removal.parentElement?.parentElement?.removeChild(removal.parentElement);
    }
}