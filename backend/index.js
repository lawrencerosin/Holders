 import express from "express";  
 import cors from "cors";
import * as  files from "node:fs"; 
import { combineRecord, parseInteger, parseProperty, parseRecord, combineAllRecords } from "./parse.js";
 
import { checkComparison } from "./condition.js";
let currentEnv;
function isPropertyOf(value, database, chart){
    let dash=0;
    let path="";
    let position;
    for( position=0; position<value.length&&dash<2; position++){
        path+=value[position];
        if(value[position]=='-')
            dash++;
    }
    
    if(path!=database+"-"+chart+"-")
        return false;
    else{
      let type="";
       for(; position<value.length&&(value.charCodeAt(position)<'0'.charCodeAt(0)||value.charCodeAt(position)>'9'.charCodeAt(0)); position++){
           type+=value[position];
       }
      
       if(type=="property")
          return true;
       else 
        return false;

    }
}
function getPath(text){
    let path="";
    let dash=0;
    for(let position=0; position<text.length&&dash<2; position++){
       path+=text[position];
       if(text[position]=='-')
        dash++;
    }
    return path;
}
function getProperty(text){
    let property="";
    for(let position=text.length-1; position>=0&&text[position]!='-'; position--){
        property+=text[position];
    }
    return property;
}
 
function goThrough(path, callback){
    for(let itemNumber=1; path+itemNumber in process.env; itemNumber++){
        
        callback(path+itemNumber);
    }
        
}

const database=express(); 
let reader;  
function setEnvFile(name){
    process.loadEnvFile(name);
    currentEnv=name;
}
function getRecords(){
    const lines=files.readFileSync(currentEnv, "utf8").split("\n");
    const records=[];
    for(let line of lines){
        let position;
        let name="";
        for(position=0; position<line.length&&line[position]!='='; position++)
            name+=line[position];
        let value="";
        for(; position<line.length; position++)
            value+=line[position];
        if(name.length>0&&value.length>0){
            const record=[name, value];
            records.push(record);
        }
    }
    return records;
    
}
function getRecordsWith(records, name){
    let nCode=1;
    const satisfyingRecords=[];
    for(let position=0; position<records.length; position++){
        console.log(records[position]);
        if(records[position][0]==name+nCode){
            satisfyingRecords.push(records[position]);
            nCode++;
        }
    }
    return satisfyingRecords;
}
function createUniqueEntry(file, path, name/*Must be unique*/){
    process.loadEnvFile(file);
    let itemNumber;
    for(itemNumber=1; Object.hasOwn(process.env, path+itemNumber); itemNumber++){
         if(process.env[path+itemNumber.toString()]==name)
            return false;
    }
    files.appendFile(file, (path+itemNumber)+"="+name+"\n", function(error){});
    return true;

}
function createEntry(file, path, info){
    process.loadEnvFile(file);
    let itemNumber;
    for(itemNumber=1; Object.hasOwn(process.env, path+itemNumber); itemNumber++);
    files.appendFile(file, (path+itemNumber)+"="+info+"\n", function(error){});
    

}
database.use(cors());
database.use(function(request, response, next){
    setEnvFile("property values.env");
    next();
})
database.get("/retrieve/:database/:chart", async function(request, response){
    
    const records=getRecords();
     const path=request.params.database+"-"+request.params.chart+"-record";
    const satisfyingRecords=getRecordsWith(records, path);
     const condition=request.query.condition.split("|");
    
     const results=[];
     
     reader=files.readFileSync("./wasm/retrieval.wasm")
   
   
     for(let current of satisfyingRecords){
           
            const result={};
            const record=parseRecord(current[1]);
           
            for(let property in request.query){
                const propertyValue=request.query[property];
                WebAssembly.instantiate(reader).then(function(code){
                const {placeInt, getInt}=code.instance.exports;
                if(!isNaN(record[propertyValue]))
                placeInt(parseInteger(record[propertyValue]), checkComparison(process.env[condition[0]], condition[1], condition[2]));
                
              })

              result[propertyValue]=record[propertyValue];
            }
            
            if(checkComparison(record[condition[0]], condition[1], condition[2])||condition=="true")
               results.push(result);
        } 
     
   response.send(results);
});
database.use(function(request, response, next){
    setEnvFile("properties.env");
    next();

});
database.get("/properties", function(request, response){
       setEnvFile("properties.env");
    const database=request.query.database;
    const chart=request.query.chart;
    const properties=[]; 
    for(let property in process.env){
       if(isPropertyOf(property, database, chart))
           properties.push(parseProperty(process.env[property]));
        
    }
    response.send(properties);
});
database.post("/newDatabase", function(request, response){
        
    if(createUniqueEntry("databases.env", "database",request.query.name))
         response.send("success");
    else
        response.send("fail");
  
});


 database.use(function(request, response, next){
    setEnvFile("property values.env");
     
    next();
});
database.post("/add/:database/:chart", function(request, response){
     setEnvFile("property values.env");
     
   const properties=[];
   const path=`${request.params.database}-${request.params.chart}-record`;
   let recordNum;
   for(recordNum=1; path+recordNum in process.env; recordNum++);
   for(let property in request.query){
       properties.push(`[${property}, ${request.query[property]}]`);
   }
  createEntry("property values.env", path, properties);
   response.send(properties);
});
database.use(function(request, response, next){
    setEnvFile("databases.env");
    next();
});
database.get("/viewDatabases", function(request, response){
   
    const databases=[];
    for(let dbNumber=1; process.env["database"+dbNumber]!==undefined; dbNumber++){ 
        databases.push(process.env["database"+dbNumber]);
    }
    response.send(databases);
})
database.post("/newChart", function(request, response){
   
    if(createUniqueEntry("charts.env", request.query.database+"-chart",request.query.name)){
       files.appendFile("properties.env", `${request.query.database}-${request.query.name}-properties=[]`, function(error){console.log("Unable to create the chart.")});
         response.send("success");
    }
    else
        response.send("fail");
})
database.get("/viewCharts/:database", function(request, response){
    process.loadEnvFile("charts.env");
    const charts=[];
    for(let itemNumber=1; process.env[request.params.database+"-chart"+itemNumber]!==undefined; itemNumber++){
        charts.push(process.env[request.params.database+"-chart"+itemNumber]);
    }
    response.send(charts);
})
database.post("/newProperty", function(request, response){
   createUniqueEntry("properties.env", `${request.query.database}-${request.query.chart}-property`, request.query.name+","+request.query.type);
   response.send("done");
});
database.use(function(request, response, next){
    setEnvFile("property values.env");
    next();
});
database.put("/change/:database/:chart", async function(request,response){
    let changedRecords=0;
    const updatedValues=[];
    let matchNumber=1;
    const lines=files.readFileSync(currentEnv, "utf8").split("\n");
    for(let line of lines){
        const parts=line.split("=");
        if(parts.length>1){
            const identifier=request.params.database+"-"+request.params.chart+"-record"+matchNumber;
            const condition=request.query.condition.split("|");
            const values=parseRecord(parts[1]);
        
            if(parts[0]==identifier){
                if(checkComparison(values[condition[0]], condition[1], condition[2])){
                    values[request.query.property]=request.query.value;
                    changedRecords++;
                }
                console.log(values);
                updatedValues.push(parts[0]+"="+combineRecord(values));
                matchNumber++;
            }
        }
    }
    files.writeFileSync(currentEnv, combineAllRecords(updatedValues), "utf8");
     
    response.send(changedRecords);
});
database.listen(9000, function(){
    console.log("Running");
});


