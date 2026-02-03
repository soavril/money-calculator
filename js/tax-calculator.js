/**
 * 퇴직소득세 계산기 - Tax Calculator Module
 *
 * 적용 기준: 2025년 현재 (2023.1.1 개정 소득세법 적용)
 * - 2023년 세법 개정으로 근속연수공제 대폭 상향 (기존 대비 약 3배)
 * - 2023.1.1 이후 퇴직자부터 적용
 *
 * 출처:
 * - 국세청: https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?mi=6444&cntntsId=7880
 * - 기획재정부 2023 세법개정: https://whatsnew.moef.go.kr
 *
 * 주의: 이 계산은 참고용 예상치입니다.
 * 실제 세액은 국세청 홈택스 또는 세무사에게 확인하세요.
 */

const TaxCalculator = {
    /**
     * 근속연수공제 구간 (2023.1.1 이후)
     * 근속연수에 따른 공제 금액
     */
    SERVICE_YEAR_DEDUCTION: [
        { years: 5, base: 0, perYear: 1000000 },           // 5년 이하: 연 100만원
        { years: 10, base: 5000000, perYear: 2000000 },    // 10년 이하: 500만 + 연 200만원
        { years: 20, base: 15000000, perYear: 2500000 },   // 20년 이하: 1500만 + 연 250만원
        { years: Infinity, base: 40000000, perYear: 3000000 } // 20년 초과: 4000만 + 연 300만원
    ],

    /**
     * 환산급여공제 구간
     */
    CONVERTED_SALARY_DEDUCTION: [
        { limit: 8000000, base: 0, rate: 1.0 },              // 800만원 이하: 전액
        { limit: 70000000, base: 8000000, rate: 0.6 },       // 7000만원 이하: 800만 + 60%
        { limit: 100000000, base: 45200000, rate: 0.55 },    // 1억원 이하: 4520만 + 55%
        { limit: 300000000, base: 61700000, rate: 0.45 },    // 3억원 이하: 6170만 + 45%
        { limit: Infinity, base: 151700000, rate: 0.35 }     // 3억원 초과: 1억5170만 + 35%
    ],

    /**
     * 소득세율 구간 (기본세율)
     */
    TAX_RATES: [
        { limit: 14000000, rate: 0.06, deduction: 0 },           // 1400만원 이하: 6%
        { limit: 50000000, rate: 0.15, deduction: 1260000 },     // 5000만원 이하: 15%
        { limit: 88000000, rate: 0.24, deduction: 5760000 },     // 8800만원 이하: 24%
        { limit: 150000000, rate: 0.35, deduction: 15440000 },   // 1.5억원 이하: 35%
        { limit: 300000000, rate: 0.38, deduction: 19940000 },   // 3억원 이하: 38%
        { limit: 500000000, rate: 0.40, deduction: 25940000 },   // 5억원 이하: 40%
        { limit: 1000000000, rate: 0.42, deduction: 35940000 },  // 10억원 이하: 42%
        { limit: Infinity, rate: 0.45, deduction: 65940000 }     // 10억원 초과: 45%
    ],

    /**
     * 지방소득세율 (퇴직소득세의 10%)
     */
    LOCAL_TAX_RATE: 0.1,

    /**
     * 근속연수 계산 (월 단위까지)
     * @param {Date} startDate - 입사일
     * @param {Date} endDate - 퇴사일
     * @returns {number} 근속연수 (소수점 포함)
     */
    calculateServiceYears(startDate, endDate) {
        const diffTime = endDate.getTime() - startDate.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        // 연 단위로 변환 (소수점 2자리)
        const years = diffDays / 365;

        // 세법상 근속연수는 1년 미만은 1년으로 계산
        return Math.max(1, Math.ceil(years));
    },

    /**
     * 근속연수공제 계산
     * @param {number} serviceYears - 근속연수
     * @returns {number} 공제 금액
     */
    calculateServiceYearDeduction(serviceYears) {
        let deduction = 0;
        let remainingYears = serviceYears;

        // 구간별 계산
        const brackets = [
            { years: 5, perYear: 1000000 },
            { years: 5, perYear: 2000000 },   // 5~10년
            { years: 10, perYear: 2500000 },  // 10~20년
            { years: Infinity, perYear: 3000000 } // 20년 초과
        ];

        for (const bracket of brackets) {
            if (remainingYears <= 0) break;

            const yearsInBracket = Math.min(remainingYears, bracket.years);
            deduction += yearsInBracket * bracket.perYear;
            remainingYears -= yearsInBracket;
        }

        return deduction;
    },

    /**
     * 환산급여 계산
     * @param {number} retirementIncome - 퇴직소득금액
     * @param {number} serviceYearDeduction - 근속연수공제
     * @param {number} serviceYears - 근속연수
     * @returns {number} 환산급여
     */
    calculateConvertedSalary(retirementIncome, serviceYearDeduction, serviceYears) {
        const base = retirementIncome - serviceYearDeduction;
        if (base <= 0) return 0;

        // 환산급여 = (퇴직소득금액 - 근속연수공제) ÷ 근속연수 × 12
        return (base / serviceYears) * 12;
    },

    /**
     * 환산급여공제 계산
     * @param {number} convertedSalary - 환산급여
     * @returns {number} 공제 금액
     */
    calculateConvertedSalaryDeduction(convertedSalary) {
        if (convertedSalary <= 0) return 0;

        for (const bracket of this.CONVERTED_SALARY_DEDUCTION) {
            if (convertedSalary <= bracket.limit) {
                if (bracket.rate === 1.0) {
                    // 800만원 이하: 전액 공제
                    return convertedSalary;
                }
                // 이전 구간 한도
                const prevLimit = this.CONVERTED_SALARY_DEDUCTION[
                    this.CONVERTED_SALARY_DEDUCTION.indexOf(bracket) - 1
                ]?.limit || 0;

                return bracket.base + (convertedSalary - prevLimit) * bracket.rate;
            }
        }

        return 0;
    },

    /**
     * 산출세액 계산
     * @param {number} taxBase - 과세표준
     * @param {number} serviceYears - 근속연수
     * @returns {number} 산출세액
     */
    calculateTaxAmount(taxBase, serviceYears) {
        if (taxBase <= 0) return 0;

        // 세율 적용
        let tax = 0;
        for (const bracket of this.TAX_RATES) {
            if (taxBase <= bracket.limit) {
                tax = taxBase * bracket.rate - bracket.deduction;
                break;
            }
        }

        // 연평균과세: (세액 ÷ 12) × 근속연수
        // 참고: 과세표준 계산 시 이미 12를 곱했으므로, 여기서 다시 근속연수 적용
        return Math.max(0, (tax / 12) * serviceYears);
    },

    /**
     * 퇴직소득세 전체 계산
     * @param {Object} input - 입력 데이터
     * @param {number} input.retirementPay - 퇴직금 (세전)
     * @param {Date} input.startDate - 입사일
     * @param {Date} input.endDate - 퇴사일
     * @returns {Object} 세금 계산 결과
     */
    calculate(input) {
        const { retirementPay, startDate, endDate } = input;

        // 1. 근속연수 계산
        const serviceYears = this.calculateServiceYears(startDate, endDate);

        // 2. 퇴직소득금액 (비과세 소득 없다고 가정)
        const retirementIncome = retirementPay;

        // 3. 근속연수공제
        const serviceYearDeduction = this.calculateServiceYearDeduction(serviceYears);

        // 4. 환산급여
        const convertedSalary = this.calculateConvertedSalary(
            retirementIncome,
            serviceYearDeduction,
            serviceYears
        );

        // 5. 환산급여공제
        const convertedSalaryDeduction = this.calculateConvertedSalaryDeduction(convertedSalary);

        // 6. 과세표준
        const taxBase = Math.max(0, convertedSalary - convertedSalaryDeduction);

        // 7. 산출세액 (퇴직소득세)
        const incomeTax = this.calculateTaxAmount(taxBase, serviceYears);

        // 8. 지방소득세
        const localTax = Math.floor(incomeTax * this.LOCAL_TAX_RATE);

        // 9. 총 세금
        const totalTax = Math.floor(incomeTax) + localTax;

        // 10. 실수령액
        const netPay = retirementPay - totalTax;

        return {
            // 입력값
            retirementPay,
            serviceYears,

            // 중간 계산값
            retirementIncome,
            serviceYearDeduction,
            convertedSalary,
            convertedSalaryDeduction,
            taxBase,

            // 세금
            incomeTax: Math.floor(incomeTax),
            localTax,
            totalTax,

            // 실수령액
            netPay,

            // 실효세율
            effectiveRate: retirementPay > 0 ? (totalTax / retirementPay) * 100 : 0
        };
    },

    /**
     * 세전 퇴직금 범위에 대한 세후 범위 계산
     * @param {Object} input
     * @param {number} input.minPay - 최소 퇴직금
     * @param {number} input.maxPay - 최대 퇴직금
     * @param {Date} input.startDate - 입사일
     * @param {Date} input.endDate - 퇴사일
     * @returns {Object} 세후 범위
     */
    calculateRange(input) {
        const { minPay, maxPay, startDate, endDate } = input;

        const minResult = this.calculate({
            retirementPay: minPay,
            startDate,
            endDate
        });

        const maxResult = this.calculate({
            retirementPay: maxPay,
            startDate,
            endDate
        });

        return {
            min: {
                gross: minPay,
                tax: minResult.totalTax,
                net: minResult.netPay,
                effectiveRate: minResult.effectiveRate
            },
            max: {
                gross: maxPay,
                tax: maxResult.totalTax,
                net: maxResult.netPay,
                effectiveRate: maxResult.effectiveRate
            },
            serviceYears: minResult.serviceYears
        };
    }
};

// 전역 객체로 노출
window.TaxCalculator = TaxCalculator;
