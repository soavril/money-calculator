/**
 * 퇴직금 예상 계산기 - Formatter Module
 * 숫자 및 날짜 포맷팅 유틸리티
 */

const Formatter = {
    /**
     * 숫자를 한국 원화 형식으로 포맷팅 (콤마 포함)
     * @param {number|string} value - 포맷팅할 숫자
     * @returns {string} 포맷팅된 문자열
     */
    formatCurrency(value) {
        if (value === null || value === undefined || value === '') {
            return '';
        }

        const num = this.parseCurrency(value);
        if (isNaN(num)) {
            return '';
        }

        return num.toLocaleString('ko-KR');
    },

    /**
     * 포맷팅된 통화 문자열을 숫자로 파싱
     * @param {string} value - 파싱할 문자열
     * @returns {number} 파싱된 숫자
     */
    parseCurrency(value) {
        if (typeof value === 'number') {
            return value;
        }

        if (typeof value !== 'string') {
            return NaN;
        }

        // 콤마, 공백, '원' 제거
        const cleaned = value.replace(/[,\s원]/g, '');
        return cleaned === '' ? 0 : parseInt(cleaned, 10);
    },

    /**
     * 만원 단위 입력을 원 단위로 변환하여 파싱
     * @param {string|number} value - 파싱할 만원 값
     * @returns {number} 원 단위 숫자
     */
    parseManWon(value) {
        if (typeof value === 'number') {
            return value * 10000;
        }

        if (typeof value !== 'string') {
            return NaN;
        }

        // 콤마, 공백, '만원', '원' 제거
        const cleaned = value.replace(/[,\s만원]/g, '');
        if (cleaned === '') return 0;

        const num = parseInt(cleaned, 10);
        return isNaN(num) ? NaN : num * 10000;
    },

    /**
     * 숫자를 "만 원" 단위로 포맷팅
     * @param {number} value - 포맷팅할 숫자
     * @returns {string} "X,XXX" 형식의 문자열
     */
    formatToManWon(value) {
        if (value === null || value === undefined) {
            return '0';
        }

        // 만 원 단위로 변환 (10000으로 나눔)
        const manWon = Math.round(value / 10000);
        return manWon.toLocaleString('ko-KR');
    },

    /**
     * 날짜를 YYYY-MM-DD 형식으로 포맷팅
     * @param {Date} date - 포맷팅할 날짜
     * @returns {string} YYYY-MM-DD 형식의 문자열
     */
    formatDate(date) {
        if (!(date instanceof Date) || isNaN(date.getTime())) {
            return '';
        }

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');

        return `${year}-${month}-${day}`;
    },

    /**
     * YYYY-MM-DD 문자열을 Date 객체로 파싱
     * @param {string} dateString - 파싱할 날짜 문자열
     * @returns {Date|null} 파싱된 Date 객체 또는 null
     */
    parseDate(dateString) {
        if (!dateString || typeof dateString !== 'string') {
            return null;
        }

        const parts = dateString.split('-');
        if (parts.length !== 3) {
            return null;
        }

        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1; // 0-indexed
        const day = parseInt(parts[2], 10);

        const date = new Date(year, month, day);

        // 유효한 날짜인지 확인
        if (
            date.getFullYear() !== year ||
            date.getMonth() !== month ||
            date.getDate() !== day
        ) {
            return null;
        }

        return date;
    },

    /**
     * 일수를 "X년 X개월" 형식으로 포맷팅
     * @param {number} days - 일수
     * @returns {string} 포맷팅된 문자열
     */
    formatDaysToYearsMonths(days) {
        if (days < 0) {
            return '0일';
        }

        const years = Math.floor(days / 365);
        const remainingDays = days % 365;
        const months = Math.floor(remainingDays / 30);

        const parts = [];

        if (years > 0) {
            parts.push(`${years}년`);
        }

        if (months > 0) {
            parts.push(`${months}개월`);
        }

        if (parts.length === 0) {
            return `${days}일`;
        }

        return parts.join(' ');
    }
};

// 전역 객체로 노출
window.Formatter = Formatter;
