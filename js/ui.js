/**
 * 퇴직금 예상 계산기 - UI Module
 * DOM 조작 및 화면 렌더링
 */

const UI = {
    /**
     * DOM 요소 캐시
     */
    elements: {},

    /**
     * UI 초기화
     */
    init() {
        this.cacheElements();
        this.setMaxDates();
    },

    /**
     * DOM 요소 캐싱
     */
    cacheElements() {
        this.elements = {
            // Form
            form: document.getElementById('retirement-form'),
            calculatorForm: document.getElementById('calculator-form'),
            // 날짜 입력 (년/월/일 분리)
            startYear: document.getElementById('start-year'),
            startMonth: document.getElementById('start-month'),
            startDay: document.getElementById('start-day'),
            endYear: document.getElementById('end-year'),
            endMonth: document.getElementById('end-month'),
            endDay: document.getElementById('end-day'),
            monthlySalary: document.getElementById('monthly-salary'),
            annualBonus: document.getElementById('annual-bonus'),
            monthlyAllowance: document.getElementById('monthly-allowance'),

            // Error messages
            startDateError: document.getElementById('start-date-error'),
            endDateError: document.getElementById('end-date-error'),
            monthlySalaryError: document.getElementById('monthly-salary-error'),

            // Sections
            underOneYear: document.getElementById('under-one-year'),
            resultSection: document.getElementById('result-section'),
            additionalFormWrapper: document.getElementById('additional-form-wrapper'),

            // Result display - 세전
            resultMin: document.getElementById('result-min'),
            resultMax: document.getElementById('result-max'),
            workingDaysDisplay: document.getElementById('working-days-display'),

            // Result display - 세후
            resultNetMin: document.getElementById('result-net-min'),
            resultNetMax: document.getElementById('result-net-max'),
            resultTaxMin: document.getElementById('result-tax-min'),
            resultTaxMax: document.getElementById('result-tax-max'),
            resultTaxRate: document.getElementById('result-tax-rate'),
            resultServiceYears: document.getElementById('result-service-years'),

            // Tax explanation
            toggleTaxExplanation: document.getElementById('toggle-tax-explanation'),
            taxExplanation: document.getElementById('tax-explanation'),

            // Buttons
            showEstimateAnyway: document.getElementById('show-estimate-anyway'),
            toggleAdditional: document.getElementById('toggle-additional'),
            recalculateBtn: document.getElementById('recalculate-btn'),
            resetBtn: document.getElementById('reset-btn')
        };
    },

    /**
     * 날짜 입력 필드 초기화 (현재 연도 기본값)
     */
    setMaxDates() {
        const today = new Date();
        // 입사연도는 현재 연도보다 작거나 같아야 함 (서버 사이드에서 추가 검증)
        // 여기서는 placeholder만 설정
    },

    /**
     * 날짜 필드에서 YYYY-MM-DD 문자열 생성
     * @param {string} type - 'start' 또는 'end'
     * @returns {string} YYYY-MM-DD 형식 문자열
     */
    getDateString(type) {
        const year = this.elements[type + 'Year'].value.trim();
        const month = this.elements[type + 'Month'].value.trim().padStart(2, '0');
        const day = this.elements[type + 'Day'].value.trim().padStart(2, '0');

        if (!year || !month || !day) {
            return '';
        }

        return `${year}-${month}-${day}`;
    },

    /**
     * 에러 메시지 표시
     * @param {string} fieldName - 필드명
     * @param {string} message - 에러 메시지
     */
    showError(fieldName, message) {
        const input = this.elements[fieldName];
        const errorEl = this.elements[fieldName + 'Error'];

        if (input) {
            input.classList.add('error');
        }

        if (errorEl) {
            errorEl.textContent = message;
        }
    },

    /**
     * 에러 메시지 숨기기
     * @param {string} fieldName - 필드명
     */
    hideError(fieldName) {
        const input = this.elements[fieldName];
        const errorEl = this.elements[fieldName + 'Error'];

        if (input) {
            input.classList.remove('error');
        }

        if (errorEl) {
            errorEl.textContent = '';
        }
    },

    /**
     * 모든 에러 초기화
     */
    clearAllErrors() {
        const fields = ['startDate', 'endDate', 'monthlySalary'];
        fields.forEach((field) => this.hideError(field));
    },

    /**
     * 폼 데이터 가져오기
     * @returns {Object} 폼 데이터
     */
    getFormData() {
        return {
            startDate: this.getDateString('start'),
            endDate: this.getDateString('end'),
            monthlySalary: this.elements.monthlySalary.value,
            annualBonus: this.elements.annualBonus.value,
            monthlyAllowance: this.elements.monthlyAllowance.value
        };
    },

    /**
     * 1년 미만 안내 화면 표시
     * @param {number} workingDays - 재직일수
     * @param {Object} estimatedRange - 예상 범위 (그래도 보기용)
     * @param {Object} taxResult - 세금 계산 결과 (그래도 보기용)
     */
    showUnderOneYearWarning(workingDays, estimatedRange, taxResult) {
        this.elements.calculatorForm.hidden = true;
        this.elements.resultSection.hidden = true;
        this.elements.underOneYear.hidden = false;
        this.elements.underOneYear.classList.add('fade-in');

        this.elements.workingDaysDisplay.textContent = workingDays;

        // 예상 범위 저장 (그래도 보기 버튼용)
        this._pendingRange = estimatedRange;
        this._pendingTaxResult = taxResult;
    },

    /**
     * 결과 화면 표시
     * @param {Object} result - 계산 결과
     * @param {Object} taxResult - 세금 계산 결과
     */
    showResult(result, taxResult) {
        this.elements.calculatorForm.hidden = true;
        this.elements.underOneYear.hidden = true;
        this.elements.resultSection.hidden = false;
        this.elements.resultSection.classList.add('fade-in');

        // 세전 범위 표시 (만 원 단위)
        const minManWon = Formatter.formatToManWon(result.estimatedRange.min);
        const maxManWon = Formatter.formatToManWon(result.estimatedRange.max);

        this.elements.resultMin.textContent = minManWon;
        this.elements.resultMax.textContent = maxManWon;

        // 세후 범위 표시
        if (taxResult) {
            this.elements.resultNetMin.textContent = Formatter.formatToManWon(taxResult.min.net);
            this.elements.resultNetMax.textContent = Formatter.formatToManWon(taxResult.max.net);
            this.elements.resultTaxMin.textContent = Formatter.formatToManWon(taxResult.min.tax);
            this.elements.resultTaxMax.textContent = Formatter.formatToManWon(taxResult.max.tax);

            // 평균 실효세율
            const avgRate = ((taxResult.min.effectiveRate + taxResult.max.effectiveRate) / 2).toFixed(1);
            this.elements.resultTaxRate.textContent = avgRate;

            // 근속연수
            this.elements.resultServiceYears.textContent = taxResult.serviceYears;
        }

        // 추가 입력 폼 초기 숨김
        this.elements.additionalFormWrapper.hidden = true;
        this.elements.toggleAdditional.textContent = '+ 추가 정보 입력하기';

        // 세금 설명 초기 숨김
        if (this.elements.taxExplanation) {
            this.elements.taxExplanation.hidden = true;
        }
    },

    /**
     * 결과 업데이트 (재계산 시)
     * @param {Object} result - 계산 결과
     * @param {Object} taxResult - 세금 계산 결과
     */
    updateResult(result, taxResult) {
        // 세전 범위
        const minManWon = Formatter.formatToManWon(result.estimatedRange.min);
        const maxManWon = Formatter.formatToManWon(result.estimatedRange.max);

        this.elements.resultMin.textContent = minManWon;
        this.elements.resultMax.textContent = maxManWon;

        // 세후 범위
        if (taxResult) {
            this.elements.resultNetMin.textContent = Formatter.formatToManWon(taxResult.min.net);
            this.elements.resultNetMax.textContent = Formatter.formatToManWon(taxResult.max.net);
            this.elements.resultTaxMin.textContent = Formatter.formatToManWon(taxResult.min.tax);
            this.elements.resultTaxMax.textContent = Formatter.formatToManWon(taxResult.max.tax);

            const avgRate = ((taxResult.min.effectiveRate + taxResult.max.effectiveRate) / 2).toFixed(1);
            this.elements.resultTaxRate.textContent = avgRate;
        }

        // 결과 박스에 업데이트 효과
        const resultBoxes = this.elements.resultSection.querySelectorAll('.result-box');
        resultBoxes.forEach(box => {
            box.classList.remove('fade-in');
            void box.offsetWidth; // reflow 강제
            box.classList.add('fade-in');
        });
    },

    /**
     * 추가 입력 폼 토글
     */
    toggleAdditionalForm() {
        const wrapper = this.elements.additionalFormWrapper;
        const btn = this.elements.toggleAdditional;

        if (wrapper.hidden) {
            wrapper.hidden = false;
            wrapper.classList.add('fade-in');
            btn.textContent = '- 추가 정보 접기';
        } else {
            wrapper.hidden = true;
            btn.textContent = '+ 추가 정보 입력하기';
        }
    },

    /**
     * 세금 설명 토글
     */
    toggleTaxExplanation() {
        const el = this.elements.taxExplanation;
        if (el) {
            if (el.hidden) {
                el.hidden = false;
                el.classList.add('fade-in');
            } else {
                el.hidden = true;
            }
        }
    },

    /**
     * 폼 초기화 및 입력 화면으로 돌아가기
     */
    resetToForm() {
        // 화면 전환
        this.elements.resultSection.hidden = true;
        this.elements.underOneYear.hidden = true;
        this.elements.calculatorForm.hidden = false;
        this.elements.calculatorForm.classList.add('fade-in');

        // 폼 초기화
        this.elements.form.reset();
        // 날짜 필드 초기화
        this.elements.startYear.value = '';
        this.elements.startMonth.value = '';
        this.elements.startDay.value = '';
        this.elements.endYear.value = '';
        this.elements.endMonth.value = '';
        this.elements.endDay.value = '';
        this.elements.monthlySalary.value = '';
        this.elements.annualBonus.value = '';
        this.elements.monthlyAllowance.value = '';
        this.clearAllErrors();

        // 추가 입력 폼 숨김
        this.elements.additionalFormWrapper.hidden = true;
        this.elements.toggleAdditional.textContent = '+ 추가 정보 입력하기';

        // 세금 설명 숨김
        if (this.elements.taxExplanation) {
            this.elements.taxExplanation.hidden = true;
        }
    },

    /**
     * 저장된 범위로 결과 표시 (1년 미만 그래도 보기)
     */
    showPendingResult() {
        if (this._pendingRange) {
            this.showResult(
                {
                    type: 'UNDER_ONE_YEAR_SHOWN',
                    estimatedRange: this._pendingRange
                },
                this._pendingTaxResult
            );
        }
    },

    /**
     * 통화 입력 필드 포맷팅 적용
     * @param {HTMLInputElement} input - 입력 요소
     */
    formatCurrencyInput(input) {
        const value = input.value;
        const formatted = Formatter.formatCurrency(value);

        if (formatted !== '') {
            input.value = formatted;
        }
    }
};

// 전역 객체로 노출
window.UI = UI;
