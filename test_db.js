const mongoose = require('mongoose');

async function test() {
  await mongoose.connect('mongodb+srv://ahmidouem_db_user:FD8ptJtSzTyJQa2G@cluster0.pm6xveq.mongodb.net/yallatir_data?appName=Cluster0');
  const db = mongoose.connection.db;
  
  const matchIdStr = '15538758';
  const matchIdNum = Number(matchIdStr);
  const query = isNaN(matchIdNum) ? { 'matches.id': matchIdStr } : { $or: [{ 'matches.id': matchIdStr }, { 'matches.id': matchIdNum }] };
  
  console.log("Query:", JSON.stringify(query));
  
  const record = await db.collection('livematches').findOne(query);
  console.log('Record found?', !!record);
  
  if(record) {
    const matchStr = record.matches.find(m => m.id === String(matchIdStr));
    const matchNum = record.matches.find(m => m.id === matchIdNum);
    console.log('Match string extracted?', !!matchStr);
    console.log('Match num extracted?', !!matchNum);
    console.log('Find function extracted?', !!record.matches.find(m => String(m.id) === String(matchIdStr)));
  }
  process.exit(0);
}

test();
