import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { ProcessedTransaction } from '../types';

// --- Helper Functions ---

const downloadFile = (content: string, fileName: string, mimeType: string) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

const escapeCsvCell = (cell: any): string => {
  const cellStr = String(cell).trim();
  // If the cell contains a comma, double quote, or newline, wrap it in double quotes
  // and escape any existing double quotes by doubling them.
  if (/[",\n]/.test(cellStr)) {
    return `"${cellStr.replace(/"/g, '""')}"`;
  }
  return cellStr;
};

// --- Export Generators ---

export const generateCsv = (transactions: ProcessedTransaction[]) => {
  const headers = ['Date', 'Type', 'Description', 'Amount', 'Currency', 'Category'];
  const rows = transactions.map(tx => [
    new Date(tx.date).toLocaleDateString(),
    tx.type,
    tx.description,
    tx.amount,
    tx.currency,
    tx.category
  ]);

  let csvContent = headers.map(escapeCsvCell).join(',') + '\n';
  rows.forEach(row => {
    csvContent += row.map(escapeCsvCell).join(',') + '\n';
  });

  downloadFile(csvContent, 'transactions.csv', 'text/csv;charset=utf-8;');
};


export const generatePdf = async (summary: any, t: (key: any, replacements?: any) => string) => {
  const summaryEl = document.getElementById('summary-section');
  const overviewEl = document.getElementById('financial-overview-section');
  const transactionsEl = document.getElementById('transaction-list-section');
  
  if (!summaryEl || !overviewEl || !transactionsEl) {
    console.error("Could not find elements for PDF export");
    return;
  }
  
  const pdf = new jsPDF({
    orientation: 'p',
    unit: 'px',
    format: 'a4',
    hotfixes: ['px_scaling'],
  });

  const pdfWidth = pdf.internal.pageSize.getWidth();

  // 1. Title
  pdf.setFontSize(24);
  pdf.text(t('pdfReportTitle'), pdfWidth / 2, 40, { align: 'center' });
  pdf.setFontSize(12);
  pdf.setTextColor(150);
  pdf.text(new Date().toLocaleString(), pdfWidth / 2, 55, { align: 'center' });

  // 2. Summary
  const summaryCanvas = await html2canvas(summaryEl, { backgroundColor: '#1e293b' });
  const summaryImgData = summaryCanvas.toDataURL('image/png');
  const summaryAspectRatio = summaryCanvas.width / summaryCanvas.height;
  const summaryImgWidth = pdfWidth - 60;
  const summaryImgHeight = summaryImgWidth / summaryAspectRatio;
  pdf.addImage(summaryImgData, 'PNG', 30, 70, summaryImgWidth, summaryImgHeight);

  // 3. Financial Overview (Charts)
  const overviewCanvas = await html2canvas(overviewEl, { backgroundColor: '#1e293b' });
  const overviewImgData = overviewCanvas.toDataURL('image/png');
  const overviewAspectRatio = overviewCanvas.width / overviewCanvas.height;
  const overviewImgWidth = pdfWidth - 60;
  const overviewImgHeight = overviewImgWidth / overviewAspectRatio;
  pdf.addImage(overviewImgData, 'PNG', 30, 80 + summaryImgHeight, overviewImgWidth, overviewImgHeight);
  
  // 4. Transaction List
  pdf.addPage();
  pdf.setFontSize(18);
  pdf.text(t('recentTransactions'), 30, 40);

  const transactionsCanvas = await html2canvas(transactionsEl, { backgroundColor: '#0f172a' });
  const transactionsImgData = transactionsCanvas.toDataURL('image/png');
  const transactionsAspectRatio = transactionsCanvas.width / transactionsCanvas.height;
  const transactionsImgWidth = pdfWidth - 60;
  const transactionsImgHeight = transactionsImgWidth / transactionsAspectRatio;
  pdf.addImage(transactionsImgData, 'PNG', 30, 60, transactionsImgWidth, transactionsImgHeight);

  pdf.save('financial_report.pdf');
};


export const generateTallyXml = (transactions: ProcessedTransaction[]) => {
  const escapeXml = (str: string) => 
    str.replace(/[<>&'"]/g, (c) => {
      switch (c) {
        case '<': return '&lt;';
        case '>': return '&gt;';
        case '&': return '&amp;';
        case "'": return '&apos;';
        case '"': return '&quot;';
        default: return c;
      }
    });

  const vouchers = transactions.map((tx, index) => {
    const vchType = tx.type === 'income' ? 'Receipt' : 'Payment';
    const date = new Date(tx.date).toISOString().split('T')[0].replace(/-/g, ''); // YYYYMMDD
    const amount = tx.amount.toFixed(2);
    const ledger = escapeXml(tx.category);
    const narration = escapeXml(tx.description);
    
    // Tally accounting follows double-entry. We assume a cash/bank ledger for the other side.
    // For an expense (Payment): Debit the Category, Credit Cash
    // For an income (Receipt): Debit Cash, Credit the Category
    const isDeemedPositive = tx.type === 'income' ? 'No' : 'Yes'; // Debit is positive in Tally terms

    return `
    <VOUCHER VCHTYPE="${vchType}" ACTION="Create">
      <DATE>${date}</DATE>
      <NARRATION>${narration}</NARRATION>
      <VOUCHERTYPENAME>${vchType}</VOUCHERTYPENAME>
      <VOUCHERNUMBER>${index + 1}</VOUCHERNUMBER>
      <PARTYLEDGERNAME>Cash</PARTYLEDGERNAME>
      <ALLLEDGERENTRIES.LIST>
        <LEDGERNAME>${ledger}</LEDGERNAME>
        <ISDEEMEDPOSITIVE>${isDeemedPositive}</ISDEEMEDPOSITIVE>
        <AMOUNT>${amount}</AMOUNT>
      </ALLLEDGERENTRIES.LIST>
      <ALLLEDGERENTRIES.LIST>
        <LEDGERNAME>Cash</LEDGERNAME>
        <ISDEEMEDPOSITIVE>${isDeemedPositive === 'Yes' ? 'No' : 'Yes'}</ISDEEMEDPOSITIVE>
        <AMOUNT>-${amount}</AMOUNT>
      </ALLLEDGERENTRIES.LIST>
    </VOUCHER>
    `;
  }).join('');

  const xmlContent = `
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Import Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
        <STATICVARIABLES>
          <SVCURRENTCOMPANY>Voice Accountant</SVCURRENTCOMPANY>
        </STATICVARIABLES>
      </REQUESTDESC>
      <REQUESTDATA>
        <TALLYMESSAGE xmlns:UDF="TallyUDF">
          ${vouchers}
        </TALLYMESSAGE>
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>
  `;

  downloadFile(xmlContent.trim(), 'tally_import.xml', 'application/xml');
};