// Clear IndexedDB database for testing
import { deleteDB } from 'idb';

async function clearDatabase() {
  try {
    console.log('🗑️ Clearing IndexedDB database...');
    await deleteDB('posdb');
    console.log('✅ Database cleared successfully!');
    console.log('🔄 Refresh the page to see new data.');
  } catch (error) {
    console.error('❌ Failed to clear database:', error);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  clearDatabase();
}

export { clearDatabase };
