/**
 * 퇴직금 예상 계산기 - Main Entry Point
 * 이벤트 바인딩 및 앱 초기화
 *
 * 세금 계산 기준: 2023.1.1 이후 퇴직자 적용 소득세법
 * 출처: 국세청 (https://www.nts.go.kr)
 */

(function () {
    'use strict';

    /**
     * 앱 상태
     */
    const state = {
        lastCalculation: null,
        lastTaxResult: null,
        formData: null
    };

    /**
     * 앱 초기화
     */
    function init() {
        UI.init();
        bindEvents();
    }

    /**
     * 이벤트 바인딩
     */
    function bindEvents() {
        const { elements } = UI;

        // 폼 제출
        elements.form.addEventListener('submit', handleSubmit);

        // 통화 입력 포맷팅
        elements.monthlySalary.addEventListener('blur', handleCurrencyBlur);
        elements.annualBonus.addEventListener('blur', handleCurrencyBlur);
        elements.monthlyAllowance.addEventListener('blur', handleCurrencyBlur);

        // 날짜 입력 시 에러 초기화
        ['startYear', 'startMonth', 'startDay'].forEach(field => {
            elements[field].addEventListener('input', () => UI.hideError('startDate'));
        });
        ['endYear', 'endMonth', 'endDay'].forEach(field => {
            elements[field].addEventListener('input', () => UI.hideError('endDate'));
        });
        elements.monthlySalary.addEventListener('input', () => UI.hideError('monthlySalary'));

        // 1년 미만 - 그래도 예상 보기
        elements.showEstimateAnyway.addEventListener('click', handleShowEstimateAnyway);

        // 추가 정보 토글
        elements.toggleAdditional.addEventListener('click', () => UI.toggleAdditionalForm());

        // 세금 설명 토글
        if (elements.toggleTaxExplanation) {
            elements.toggleTaxExplanation.addEventListener('click', () => UI.toggleTaxExplanation());
        }

        // 재계산
        elements.recalculateBtn.addEventListener('click', handleRecalculate);

        // 다시 계산하기
        elements.resetBtn.addEventListener('click', () => UI.resetToForm());
    }

    /**
     * 폼 제출 핸들러
     * @param {Event} e
     */
    function handleSubmit(e) {
        e.preventDefault();

        // 폼 데이터 가져오기
        const formData = UI.getFormData();
        state.formData = formData;

        // 유효성 검사
        const validation = Validation.validateForm(formData);

        UI.clearAllErrors();

        if (!validation.valid) {
            // 에러 표시
            if (validation.errors.startDate) {
                UI.showError('startDate', validation.errors.startDate);
            }
            if (validation.errors.endDate) {
                UI.showError('endDate', validation.errors.endDate);
            }
            if (validation.errors.monthlySalary) {
                UI.showError('monthlySalary', validation.errors.monthlySalary);
            }
            return;
        }

        // 퇴직금 계산
        const result = calculate(formData);

        // 세금 계산
        const taxResult = calculateTax(result, formData);

        // 상태 저장
        state.lastCalculation = result;
        state.lastTaxResult = taxResult;

        // 결과에 따른 화면 표시
        if (result.type === 'UNDER_ONE_YEAR') {
            UI.showUnderOneYearWarning(result.workingDays, result.estimatedRange, taxResult);
            trackEvent('under_one_year', { working_days: result.workingDays });
        } else {
            UI.showResult(result, taxResult);
            trackEvent('result_view', {
                working_days: result.workingDays,
                range_width: result.estimatedRange.max - result.estimatedRange.min,
                service_years: taxResult.serviceYears
            });
        }
    }

    /**
     * 퇴직금 계산
     * @param {Object} formData - 폼 데이터
     * @returns {Object} 계산 결과
     */
    function calculate(formData) {
        const startDate = Formatter.parseDate(formData.startDate);
        const endDate = Formatter.parseDate(formData.endDate);
        // 만원 단위 입력을 원 단위로 변환
        const monthlySalary = Formatter.parseManWon(formData.monthlySalary);
        const annualBonus = Formatter.parseManWon(formData.annualBonus) || 0;
        const monthlyAllowance = Formatter.parseManWon(formData.monthlyAllowance) || 0;

        return Calculator.calculate({
            startDate,
            endDate,
            monthlySalary,
            annualBonus,
            monthlyAllowance
        });
    }

    /**
     * 세금 계산
     * @param {Object} result - 퇴직금 계산 결과
     * @param {Object} formData - 폼 데이터
     * @returns {Object} 세금 계산 결과
     */
    function calculateTax(result, formData) {
        const startDate = Formatter.parseDate(formData.startDate);
        const endDate = Formatter.parseDate(formData.endDate);

        return TaxCalculator.calculateRange({
            minPay: result.estimatedRange.min,
            maxPay: result.estimatedRange.max,
            startDate,
            endDate
        });
    }

    /**
     * 통화 입력 blur 핸들러
     * @param {Event} e
     */
    function handleCurrencyBlur(e) {
        UI.formatCurrencyInput(e.target);
    }

    /**
     * 1년 미만 그래도 보기 핸들러
     */
    function handleShowEstimateAnyway() {
        UI.showPendingResult();
        trackEvent('under_one_year_show_anyway');
    }

    /**
     * 재계산 핸들러
     */
    function handleRecalculate() {
        const formData = UI.getFormData();

        // 선택적 필드 검증
        const bonusValidation = Validation.validateOptionalAmount(formData.annualBonus);
        const allowanceValidation = Validation.validateOptionalAmount(formData.monthlyAllowance);

        if (!bonusValidation.valid || !allowanceValidation.valid) {
            return;
        }

        // 저장된 기본 데이터와 병합
        const mergedData = {
            ...state.formData,
            annualBonus: formData.annualBonus,
            monthlyAllowance: formData.monthlyAllowance
        };

        // 재계산
        const result = calculate(mergedData);
        const taxResult = calculateTax(result, mergedData);

        // 상태 업데이트
        state.lastCalculation = result;
        state.lastTaxResult = taxResult;

        // 결과 업데이트
        UI.updateResult(result, taxResult);

        trackEvent('recalculate_click', {
            has_bonus: formData.annualBonus !== '',
            has_allowance: formData.monthlyAllowance !== ''
        });
    }

    /**
     * 이벤트 트래킹 (GA4 호환)
     * @param {string} eventName - 이벤트 이름
     * @param {Object} params - 이벤트 파라미터
     */
    function trackEvent(eventName, params = {}) {
        // Google Analytics 4
        if (typeof gtag === 'function') {
            gtag('event', eventName, params);
        }

        // 콘솔 로그 (개발용)
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
            console.log('[Analytics]', eventName, params);
        }
    }

    // DOM 로드 후 초기화
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
