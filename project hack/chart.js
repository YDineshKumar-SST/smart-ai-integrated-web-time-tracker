function drawChart(data) {
    const canvas=document.getElementById("chart");
    const ctx=canvas.getContext("2d");

    ctx.clearRect(0,0,canvas.width,canvas.height);

    const max=Math.max(...data.map(d=>d[1]),1);
    const barWidth=40;

    data.forEach((item,index)=>{
        const height=(item[1]/max)*100;
        ctx.fillStyle="#007bff";
        ctx.fillRect(index*50+10,140-height,barWidth,height);
    });
}