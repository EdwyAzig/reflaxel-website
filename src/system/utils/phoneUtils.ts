export const formatItalianPhoneNumber = (val: string) => {
    if (!val) return '';
    
    // Allow user to clear the input
    if (val === '+39' || val === '+39 ' || val === '+3') return val;
    
    // Strip everything except digits
    let digits = val.replace(/\D/g, '');
    if (!digits) return val.startsWith('+') ? '+' : '';

    // Remove leading '39' if it appears to be the prefix (e.g. if the next digit is '3' for mobile, or '0' for landline, or even if they just typed '39')
    // We safely strip it so we can re-add it cleanly as +39
    if (digits.startsWith('39')) {
        digits = digits.substring(2);
    }
    
    // Prefix is always +39
    const prefix = '+39';
    
    let formatted = prefix;
    if (digits.length > 0) formatted += ' ' + digits.substring(0, 3);
    if (digits.length > 3) formatted += ' ' + digits.substring(3, 6);
    if (digits.length > 6) formatted += ' ' + digits.substring(6, 12); 

    return formatted;
};
